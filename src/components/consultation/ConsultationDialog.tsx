'use client';

import { useEffect, useRef, useState, type ReactElement } from 'react';
import { useParams, usePathname } from 'next/navigation';
import { isSupportedLocale, normalizeLocale, type LocaleCode } from '@/lib/locales';
import { getDefaultLocaleForSiteVariant } from '@/lib/siteRouting';
import { createRybbitConsultCapture } from '@/lib/rybbitConversion';
import { runAfterIdle } from '@/lib/runAfterIdle';
import type { ConsultationDialogContentProps } from './ConsultationDialogContent';

const CONSULTATION_TRIGGER_SELECTOR = 'a[data-consultation-trigger="true"]';
const HOME_SOURCE = process.env.NEXT_PUBLIC_ATTRIBUTION_SOURCE?.trim();
const CUSTOMERS_SOURCE = process.env.NEXT_PUBLIC_CUSTOMERS_SOURCE?.trim() || 'customers';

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
  const [dialog, setDialog] = useState<ReactElement | null>(null);

  useEffect(
    () =>
      runAfterIdle(() => {
        void loadContent().catch(() => {});
      }),
    []
  );

  useEffect(() => {
    let active: Omit<ConsultationDialogContentProps, 'copy'> | null = null;
    const onClose = () => {
      active = null;
      setDialog(null);
    };

    const handleConsultationClick = async (event: MouseEvent) => {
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
      if (active) return;
      const sourceId = trigger.dataset.rybbitPropSource?.trim();
      const request = {
        locale: localized ? prefix : locale,
        trigger,
        submissionSource: pathname?.startsWith('/customers') ? CUSTOMERS_SOURCE : HOME_SOURCE,
        rybbitConsultCapture: sourceId ? createRybbitConsultCapture(sourceId) : undefined,
        onClose
      };
      active = request;
      setDialog(<LoadingDialog {...request} />);

      const loaded = await Promise.all([
        loadContent(),
        import(`@/locales/${request.locale}.json`).then((m) => m.default.Home.consultationDialog)
      ]).catch(() => null);

      // A closed or superseded request must never reopen or navigate.
      if (active !== request) return;
      if (!loaded || !loaded[1]) {
        onClose();
        if (sourceId) url.searchParams.set('consult_entry', sourceId);
        window.location.assign(url.href);
        return;
      }
      const [{ default: Content }, copy] = loaded;
      setDialog(<Content {...request} copy={copy} />);
    };

    // Capture before Next Link starts client navigation.
    document.addEventListener('click', handleConsultationClick, true);
    return () => {
      document.removeEventListener('click', handleConsultationClick, true);
      if (active) onClose();
    };
  }, [pathname, locale]);

  return dialog;
}
