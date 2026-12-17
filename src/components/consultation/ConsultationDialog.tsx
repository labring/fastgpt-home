'use client';

import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useParams, usePathname } from 'next/navigation';
import { isSupportedLocale, normalizeLocale, type LocaleCode } from '@/lib/locales';
import { getDefaultLocaleForSiteVariant } from '@/lib/siteRouting';
import { createRybbitConsultCapture } from '@/lib/rybbitConversion';
import { runAfterIdle } from '@/lib/runAfterIdle';
import type { ConsultationDialogContentProps } from './ConsultationDialogContent';

const CONSULTATION_TRIGGER_SELECTOR = 'a[data-consultation-trigger="true"]';
const HOME_SOURCE = process.env.NEXT_PUBLIC_ATTRIBUTION_SOURCE?.trim();
const CUSTOMERS_SOURCE = process.env.NEXT_PUBLIC_CUSTOMERS_SOURCE?.trim() || 'customers';

type DialogRequest = Omit<ConsultationDialogContentProps, 'onClose' | 'fallback'> & {
  href: string;
};

const loadingCopy: Record<LocaleCode, [string, string]> = {
  zh: ['正在加载咨询表单', '关闭'],
  'zh-hant': ['正在載入諮詢表單', '關閉'],
  en: ['Loading contact form', 'Close'],
  ja: ['お問い合わせフォームを読み込み中', '閉じる'],
  ar: ['جارٍ تحميل نموذج التواصل', 'إغلاق'],
  vi: ['Đang tải biểu mẫu liên hệ', 'Đóng'],
  th: ['กำลังโหลดแบบฟอร์มติดต่อ', 'ปิด'],
  id: ['Memuat formulir kontak', 'Tutup'],
  ms: ['Memuatkan borang hubungan', 'Tutup']
};

const loadContent = () => import('./ConsultationDialogContent');
const ConsultationDialogContent = lazy(() =>
  loadContent().catch(() => ({
    default: ({ fallback }: ConsultationDialogContentProps) => fallback
  }))
);

function ContactRedirect({ href }: { href: string }) {
  useEffect(() => {
    window.location.assign(href);
  }, [href]);
  return null;
}

function LoadingDialog({
  locale,
  trigger,
  onClose
}: Pick<ConsultationDialogContentProps, 'locale' | 'trigger' | 'onClose'>) {
  const ref = useRef<HTMLDialogElement>(null);
  const [loading, close] = loadingCopy[locale];
  useEffect(() => {
    const dialog = ref.current!;
    if (dialog.showModal) dialog.showModal();
    else dialog.open = true;
    return () => dialog.close?.();
  }, []);

  const dismiss = () => {
    ref.current?.close?.();
    trigger.focus();
    onClose();
  };

  return (
    <dialog
      ref={ref}
      aria-label={loading}
      onCancel={dismiss}
      className="m-auto rounded-xl bg-white p-4 text-[#101828] shadow-xl backdrop:bg-black/55"
    >
      <div className="flex items-center gap-3">
        <span
          aria-hidden
          className="size-5 rounded-full border-2 border-[#155eef] border-t-transparent motion-safe:animate-spin"
        />
        <span role="status" className="text-sm">
          {loading}
        </span>
        <button
          type="button"
          onClick={dismiss}
          aria-label={close}
          className="size-9 rounded-md text-2xl hover:bg-[#f2f4f7]"
        >
          ×
        </button>
      </div>
    </dialog>
  );
}

export default function ConsultationDialog() {
  const params = useParams<{ lang?: string }>();
  const pathname = usePathname();
  const locale = normalizeLocale(params?.lang || getDefaultLocaleForSiteVariant());
  const [dialog, setDialog] = useState<DialogRequest | null>(null);
  const opening = useRef(false);

  useEffect(
    () =>
      runAfterIdle(() => {
        void loadContent().catch(() => {});
      }),
    []
  );

  useEffect(() => {
    const handleConsultationClick = (event: MouseEvent) => {
      if (
        !(event.target instanceof Element) ||
        event.button !== 0 ||
        event.defaultPrevented ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return;

      const trigger = event.target.closest<HTMLAnchorElement>(CONSULTATION_TRIGGER_SELECTOR);
      if (!trigger) return;
      let url: URL;
      try {
        url = new URL(trigger.href, window.location.href);
      } catch {
        return;
      }
      const prefix = url.pathname.split('/')[1];
      const localized = isSupportedLocale(prefix);
      const path = localized ? `/${prefix}/contact` : '/contact';
      if (url.origin !== window.location.origin || url.pathname.replace(/\/$/, '') !== path) return;

      event.preventDefault();
      if (opening.current) return;
      opening.current = true;
      const sourceId = trigger.dataset.rybbitPropSource?.trim();
      const dialogLocale = localized ? prefix : locale;
      setDialog({
        locale: dialogLocale,
        href: url.href,
        trigger,
        submissionSource: pathname?.startsWith('/customers') ? CUSTOMERS_SOURCE : HOME_SOURCE,
        rybbitConsultCapture: sourceId ? createRybbitConsultCapture(sourceId) : undefined,
        copyPromise: import(`@/locales/${dialogLocale}.json`)
          .then((m) => m.default.Home.consultationDialog)
          .catch(() => null)
      });
    };

    // Capture before Next Link starts client navigation.
    document.addEventListener('click', handleConsultationClick, true);
    return () => document.removeEventListener('click', handleConsultationClick, true);
  }, [pathname, locale]);

  if (!dialog) return null;
  const onClose = () => {
    opening.current = false;
    setDialog(null);
  };

  return (
    <Suspense
      fallback={<LoadingDialog locale={dialog.locale} trigger={dialog.trigger} onClose={onClose} />}
    >
      <ConsultationDialogContent
        {...dialog}
        fallback={<ContactRedirect href={dialog.href} />}
        onClose={onClose}
      />
    </Suspense>
  );
}
