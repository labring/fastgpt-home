'use client';

import { FormEvent, useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, LoaderCircle, Sparkles } from 'lucide-react';
import {
  buildContactAttributionFields,
  getLastTouchUtmSnapshot,
  getSubmissionSource,
  getVisitorId,
  reportAnonymousAttribution,
  resolveSubmissionSourcePagePath,
  trackVisit
} from '@/lib/leadAttribution';
import { fetchWithTimeout } from '@/lib/fetchWithTimeout';
import { isValidEmail, isValidPhone, resolveCrmSubmitError } from '@/lib/contactSubmission';
import {
  clearContactFormDraft,
  readContactFormDraft,
  readContactFormDraftSnapshot,
  writeContactFormDraft
} from '@/lib/contactFormStorage';
import {
  CONTACT_OPTIONS,
  INITIAL_CONTACT_FORM,
  type ContactFormValues,
  getContactCopy,
  getContactOptionLabel
} from '@/components/contact/contactCopy';
import { getPublicationUrls, isPreviewSite } from '@/lib/siteRouting';
import { trackRybbitEvent } from '@/lib/rybbit';
import {
  getCurrentCanonicalPageUrl,
  getRedirectedConsultCapture,
  resolveDefaultConsultationTopic,
  type RybbitConsultCapture
} from '@/lib/rybbitConversion';
import { RYBBIT_EVENTS } from '@/lib/rybbitEvents';

type ContactFormProps = {
  locale: string;
  variant?: 'modal' | 'page';
  submissionSource?: string;
  rybbitConsultCapture?: RybbitConsultCapture;
  onSuccess?: () => void;
  onClose?: () => void;
};

const CRM_API_URL = process.env.NEXT_PUBLIC_CRM_API_URL?.trim().replace(/\/$/, '') || '';
const PRIVACY_POLICY_URL = getPublicationUrls('https://doc.fastgpt.io/guide/version/cloud/privacy');
const OPEN_SOURCE_DOCS_URL = getPublicationUrls('https://doc.fastgpt.io/guide/getting-started');
const OPEN_SOURCE_COMMUNITY_URL = 'https://github.com/labring/FastGPT';

function FieldLabel({
  children,
  required,
  requiredText,
  optionalText
}: {
  children: string;
  required?: boolean;
  requiredText: string;
  optionalText?: string;
}) {
  return (
    <span className="mb-2 flex items-center gap-1 text-[13px] font-medium leading-5 text-[#1d2939]">
      {required && (
        <span className="text-[15px] font-semibold leading-4 text-[#e5484d]" aria-hidden="true">
          *
        </span>
      )}
      {children}
      {required && <span className="sr-only">{requiredText}</span>}
      {!required && optionalText && (
        <span className="text-[12px] font-normal text-[#98a2b3]">({optionalText})</span>
      )}
    </span>
  );
}

function FieldError({ id, message }: { id: string; message?: string }) {
  return (
    <p
      id={id}
      role={message ? 'alert' : undefined}
      aria-hidden={!message}
      className="mt-0.5 h-4 overflow-hidden truncate text-[11px] leading-4 text-[#d92d20]"
    >
      {message || '\u00a0'}
    </p>
  );
}

const TEXT_CONTACT_FIELDS = ['name', 'company', 'phone', 'email'] as const;

export default function ContactForm({
  locale,
  variant = 'page',
  submissionSource,
  rybbitConsultCapture: clickedEntry,
  onSuccess,
  onClose
}: ContactFormProps) {
  const copy = getContactCopy(locale);
  const [redirectedEntry, setRedirectedEntry] = useState<RybbitConsultCapture>();
  const capture = clickedEntry ?? redirectedEntry;
  const defaultConsultationTopic = resolveDefaultConsultationTopic(capture?.sourceId);
  const [values, setValues] = useState<ContactFormValues>({
    ...INITIAL_CONTACT_FORM,
    consultationTopic: defaultConsultationTopic
  });
  const [visitorId, setVisitorId] = useState('');
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success'>('idle');
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof ContactFormValues, string>>>(
    {}
  );
  const firstFocus = useRef<'pending' | 'automatic' | 'sent'>('pending');
  const eventProps = { source_id: capture?.sourceId || 'direct', variant };
  const [hasUserEdited, setHasUserEdited] = useState(false);

  useEffect(() => {
    queueMicrotask(() => {
      setVisitorId(getVisitorId());
      const entry =
        variant === 'page' && !clickedEntry
          ? getRedirectedConsultCapture(resolveSubmissionSourcePagePath())
          : undefined;
      setRedirectedEntry(entry);

      const draft = readContactFormDraft();
      if (draft || entry) {
        const topic = resolveDefaultConsultationTopic((clickedEntry ?? entry)?.sourceId);
        setValues((current) => ({
          ...(draft ?? current),
          consultationTopic: draft?.consultationTopic || current.consultationTopic || topic
        }));
      }
    });
  }, [variant, clickedEntry]);

  useEffect(() => {
    if (!hasUserEdited) return;
    if (Object.values(values).some(Boolean)) writeContactFormDraft(values);
    else clearContactFormDraft();
  }, [hasUserEdited, values]);

  const validateField = (
    name: (typeof TEXT_CONTACT_FIELDS)[number] | 'consultationTopic',
    value: string
  ) => {
    if (name === 'email') return !value.trim() || isValidEmail(value) ? '' : copy.emailError;
    if (!value.trim()) {
      const template =
        name === 'consultationTopic'
          ? copy.validation.requiredChoice
          : copy.validation.requiredText;
      return template.replace('{field}', copy.fields[name]);
    }
    return name === 'phone' && !isValidPhone(value) ? copy.phoneError : '';
  };

  const setFieldError = (name: keyof ContactFormValues, message: string) => {
    setFieldErrors((current) => ({ ...current, [name]: message }));
  };

  const updateValue = (name: keyof ContactFormValues, value: string) => {
    setHasUserEdited(true);
    setValues((current) => ({ ...current, [name]: value }));
    if (error) setError('');

    if (fieldErrors[name]) setFieldError(name, '');
  };

  const trackFirstFocus = () => {
    if (firstFocus.current !== 'pending') return;
    firstFocus.current = 'sent';
    trackRybbitEvent(RYBBIT_EVENTS.consultFormFirstFocus, eventProps);
  };

  const focusInvalidField = (form: HTMLFormElement, field: string) => {
    const name = field === 'consultationTopic' ? 'consultation_topic' : field;
    // Focus for correction without attributing it to a user-initiated field visit.
    const previous = firstFocus.current;
    firstFocus.current = 'automatic';
    form.querySelector<HTMLInputElement>(`[name="${name}"]`)?.focus();
    firstFocus.current = previous;
  };

  const validateForm = (form: HTMLFormElement) => {
    const nextErrors: Partial<Record<keyof ContactFormValues, string>> = {};
    for (const field of [...TEXT_CONTACT_FIELDS, 'consultationTopic'] as const) {
      const message = validateField(field, values[field]);
      if (message) nextErrors[field] = message;
    }

    setFieldErrors(nextErrors);
    const [field] = Object.keys(nextErrors);
    if (!field) return true;

    trackRybbitEvent(RYBBIT_EVENTS.consultSubmitError, {
      ...eventProps,
      reason: 'validation',
      field
    });
    focusInvalidField(form, field);
    return false;
  };

  const reset = () => {
    setHasUserEdited(false);
    setValues({
      ...INITIAL_CONTACT_FORM,
      consultationTopic: defaultConsultationTopic
    });
    setError('');
    setFieldErrors({});
    firstFocus.current = 'pending';
    setStatus('idle');
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');

    if (!CRM_API_URL) {
      if (isPreviewSite) return;
      setError(copy.configErrorBody);
      return;
    }
    trackRybbitEvent(RYBBIT_EVENTS.consultSubmitClick, eventProps);
    const form = event.currentTarget;
    if (!validateForm(form)) return;

    const currentVisitorId = visitorId || getVisitorId();
    if (!currentVisitorId) {
      trackRybbitEvent(RYBBIT_EVENTS.consultSubmitError, { ...eventProps, reason: 'visitor_id' });
      setError(copy.visitorError);
      return;
    }

    const submittedDraft = readContactFormDraftSnapshot();
    setStatus('submitting');
    try {
      const resolvedSubmissionSource = getSubmissionSource(submissionSource);
      const storedUtm = getLastTouchUtmSnapshot();
      trackVisit();
      const attributionFields = buildContactAttributionFields({
        variant,
        entryPageUrl: capture?.entryPageUrl,
        storedUtm
      });
      // Attribution is best-effort telemetry and must not block the contact
      // form when its tracking endpoint is unavailable.
      void reportAnonymousAttribution();
      const response = await fetchWithTimeout(`${CRM_API_URL}/contacts/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: values.name.trim(),
          phone: values.phone.trim(),
          email: values.email.trim() || null,
          company: values.company.trim(),
          position: null,
          used_open_source: null,
          consultation_topic: values.consultationTopic,
          project_stage: null,
          budget: null,
          notes: values.notes.trim() || null,
          visitor_id: currentVisitorId,
          source: resolvedSubmissionSource,
          ...attributionFields
        })
      });

      if (!response.ok) {
        const resolvedError = await resolveCrmSubmitError(response, {
          locale,
          genericError: copy.genericError,
          rateLimitError: copy.rateLimitError,
          phoneError: copy.phoneError,
          emailError: copy.emailError
        });
        if (resolvedError.invalidPhone) setFieldError('phone', copy.phoneError);
        if (resolvedError.invalidEmail) setFieldError('email', copy.emailError);
        if (resolvedError.invalidPhone || resolvedError.invalidEmail) {
          focusInvalidField(form, resolvedError.invalidPhone ? 'phone' : 'email');
        }
        trackRybbitEvent(RYBBIT_EVENTS.consultSubmitError, {
          ...eventProps,
          reason:
            response.status === 422
              ? 'crm_validation'
              : response.status === 429
              ? 'rate_limit'
              : 'crm_error'
        });
        setError(resolvedError.message);
        setStatus('idle');
        return;
      }

      const pageUrl = getCurrentCanonicalPageUrl();
      const successProps = {
        ...eventProps,
        crm_visitor_id: currentVisitorId,
        source: capture?.source || resolvedSubmissionSource,
        page_url: pageUrl,
        entry_page_url: capture?.entryPageUrl || pageUrl
      };

      // Another form may have saved new edits while this request was in flight.
      if (submittedDraft !== null && readContactFormDraftSnapshot() === submittedDraft) {
        clearContactFormDraft();
      }
      setHasUserEdited(false);
      setStatus('success');
      onSuccess?.();

      void Promise.resolve()
        .then(() => response.json() as Promise<{ submission_id?: unknown }>)
        .then((result) => {
          if (typeof result.submission_id === 'string') {
            trackRybbitEvent(RYBBIT_EVENTS.businessConsultSubmitSuccess, {
              ...successProps,
              submission_id: result.submission_id
            });
          }
        })
        .catch(() => {
          // Analytics failures must not turn a saved CRM lead into an error.
        });
    } catch {
      trackRybbitEvent(RYBBIT_EVENTS.consultSubmitError, {
        ...eventProps,
        reason: 'request_failed'
      });
      setError(copy.genericError);
      setStatus('idle');
    }
  };

  if (!CRM_API_URL && !isPreviewSite) {
    return (
      <div
        role="alert"
        data-crm-config-error
        className="flex min-h-[280px] flex-col items-start justify-center border-y border-[#fee4e2] bg-[#fffafa] px-5 py-10 sm:px-8"
      >
        <span className="mb-5 inline-flex size-10 items-center justify-center rounded-md border border-[#fecdca] bg-white text-[#d92d20]">
          <AlertTriangle size={20} aria-hidden />
        </span>
        <h2 className="m-0 text-[20px] font-semibold leading-7 text-[#101828]">
          {copy.configErrorTitle}
        </h2>
        <p className="mt-2 max-w-[520px] text-[14px] leading-6 text-[#667085]">
          {copy.configErrorBody}
        </p>
      </div>
    );
  }

  if (status === 'success') {
    return (
      <div
        role="status"
        className="flex min-h-[380px] flex-col items-center justify-center px-5 py-12 text-center sm:px-8"
      >
        <span className="mb-5 inline-flex size-12 items-center justify-center rounded-md bg-[#ecfdf3] text-[#079455]">
          <CheckCircle2 size={26} strokeWidth={1.8} aria-hidden />
        </span>
        <h2 className="m-0 text-[22px] font-semibold leading-8 text-[#101828]">
          {copy.successTitle}
        </h2>
        <p className="mt-2 max-w-[420px] text-[14px] leading-6 text-[#667085]">
          {copy.successBody}
        </p>
        <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row">
          <button
            type="button"
            onClick={reset}
            className="h-10 rounded-md border border-[#d0d5dd] bg-white px-4 text-[13px] font-medium text-[#344054] transition-colors hover:bg-[#f9fafb] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155eef]"
          >
            {copy.submitAnother}
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-md bg-[#155eef] px-4 text-[13px] font-medium text-white transition-colors hover:bg-[#004eeb] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155eef] focus-visible:ring-offset-2"
            >
              {copy.close}
            </button>
          )}
        </div>
      </div>
    );
  }

  const textInputClass =
    'h-11 w-full rounded-md border border-[#d0d5dd] bg-white px-3 text-[14px] text-[#101828] outline-none placeholder:text-[#98a2b3] transition-colors focus:border-[#155eef] focus:ring-2 focus:ring-[#155eef]/15';

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className={
        variant === 'modal'
          ? 'px-5 py-4 sm:px-8 sm:py-8 max-sm:[&_input]:text-base max-sm:[&_textarea]:text-base'
          : 'px-5 pb-6 pt-5 sm:px-8 sm:pb-8'
      }
    >
      <input type="hidden" name="visitor_id" value={visitorId} />
      <p
        data-contact-offer-hook="true"
        className={`${
          variant === 'modal' ? 'mb-3.5 sm:mb-5 lg:max-w-[calc(100%-2.5rem)]' : 'mb-5'
        } inline-flex max-w-full items-center gap-2 rounded-md border border-[#dbe7ff] bg-[#f5f8ff] px-3 py-1.5 text-[13px] font-medium leading-5 text-[#1d2939] sm:text-[14px]`}
      >
        <Sparkles className="size-4 shrink-0 text-[#155eef]" strokeWidth={1.9} aria-hidden />
        <span className="min-w-0">{copy.offerHook}</span>
      </p>
      <div
        onFocusCapture={trackFirstFocus}
        onChangeCapture={trackFirstFocus}
        className={
          variant === 'modal'
            ? 'grid grid-cols-1 gap-x-5 sm:grid-cols-2 sm:gap-y-3'
            : 'grid grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-2'
        }
      >
        {TEXT_CONTACT_FIELDS.map((name) => {
          const fieldError = fieldErrors[name];
          const isOptional = name === 'email';
          return (
            <label key={name} className="block min-w-0">
              <FieldLabel
                required={!isOptional}
                requiredText={copy.required}
                optionalText={isOptional ? copy.optional : undefined}
              >
                {copy.fields[name]}
              </FieldLabel>
              <input
                name={name}
                type={name === 'phone' ? 'tel' : name === 'email' ? 'email' : 'text'}
                autoComplete={name === 'company' ? 'organization' : name === 'phone' ? 'tel' : name}
                value={values[name]}
                required={!isOptional}
                readOnly={status === 'submitting'}
                maxLength={
                  name === 'phone' ? 32 : name === 'email' ? 254 : name === 'company' ? 200 : 120
                }
                onChange={(event) => updateValue(name, event.target.value)}
                onBlur={() => setFieldError(name, validateField(name, values[name]))}
                placeholder={copy.placeholders[name]}
                aria-invalid={Boolean(fieldError)}
                aria-describedby={fieldError ? name + '-error' : undefined}
                className={
                  textInputClass +
                  (fieldError
                    ? ' border-[#d92d20] focus:border-[#d92d20] focus:ring-[#f04438]/15'
                    : '')
                }
              />
              <FieldError id={name + '-error'} message={fieldError} />
            </label>
          );
        })}

        <fieldset disabled={status === 'submitting'} className="min-w-0 sm:col-span-2">
          <legend>
            <FieldLabel required requiredText={copy.required}>
              {copy.fields.consultationTopic}
            </FieldLabel>
          </legend>
          <div
            className={
              variant === 'page'
                ? 'grid grid-cols-2 gap-2.5 sm:grid-cols-4'
                : 'grid grid-cols-2 gap-2.5'
            }
          >
            {CONTACT_OPTIONS.consultationTopic.map((option) => {
              const selected = values.consultationTopic === option;
              return (
                <label
                  key={option}
                  className={`flex min-h-11 cursor-pointer items-center justify-start gap-2 rounded-md border px-3 py-2 text-[14px] font-medium transition-colors focus-within:ring-2 focus-within:ring-[#155eef]/20 focus-within:ring-offset-1 ${
                    selected
                      ? 'border-[#155eef] bg-[#eef4ff] text-[#155eef]'
                      : fieldErrors.consultationTopic
                      ? 'border-[#d92d20] bg-[#fffafa] text-[#344054] hover:border-[#b42318]'
                      : 'border-[#d0d5dd] bg-white text-[#344054] hover:border-[#98a2b3] hover:bg-[#f9fafb]'
                  }`}
                >
                  <input
                    type="radio"
                    name="consultation_topic"
                    value={option}
                    checked={selected}
                    required
                    onChange={() => updateValue('consultationTopic', option)}
                    aria-describedby={
                      fieldErrors.consultationTopic ? 'consultationTopic-error' : undefined
                    }
                    className="sr-only"
                  />
                  <span
                    aria-hidden="true"
                    className={`flex size-4 shrink-0 items-center justify-center rounded-full border ${
                      selected ? 'border-[#155eef]' : 'border-[#98a2b3]'
                    }`}
                  >
                    {selected && <span className="size-2 rounded-full bg-[#155eef]" />}
                  </span>
                  <span className="leading-5">{getContactOptionLabel(copy, option)}</span>
                </label>
              );
            })}
          </div>
          <FieldError id="consultationTopic-error" message={fieldErrors.consultationTopic} />
        </fieldset>

        <label className="block min-w-0 sm:col-span-2">
          <FieldLabel requiredText={copy.required} optionalText={copy.optional}>
            {copy.fields.notes}
          </FieldLabel>
          <textarea
            name="notes"
            value={values.notes}
            readOnly={status === 'submitting'}
            maxLength={1000}
            rows={variant === 'modal' ? 3 : 4}
            onChange={(event) => updateValue('notes', event.target.value)}
            placeholder={copy.placeholders.notes}
            className={`contact-notes-textarea w-full rounded-md border border-[#d0d5dd] bg-white px-3 py-2.5 text-[14px] leading-6 text-[#101828] outline-none placeholder:text-[#98a2b3] transition-colors focus:border-[#155eef] focus:ring-2 focus:ring-[#155eef]/15 ${
              variant === 'modal' ? 'h-[72px] resize-none sm:h-24' : 'resize-y'
            }`}
          />
        </label>
      </div>

      {isPreviewSite && !CRM_API_URL && (
        <p
          role="status"
          data-crm-preview="true"
          className="mt-5 rounded-md border border-[#dbe7ff] bg-[#f5f8ff] px-3 py-2.5 text-[13px] leading-5 text-[#475467]"
        >
          {copy.previewNotice}
        </p>
      )}

      <button
        type="submit"
        disabled={status === 'submitting' || !CRM_API_URL}
        className={`${
          variant === 'modal' ? 'mt-3 sm:mt-5' : 'mt-6'
        } inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-[#155eef] px-5 text-[14px] font-medium text-white transition-colors hover:bg-[#004eeb] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155eef] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-[#84adff]`}
      >
        {status === 'submitting' && <LoaderCircle className="animate-spin" size={17} aria-hidden />}
        {status === 'submitting' ? copy.submitting : copy.submit}
      </button>

      {error && (
        <div
          role="alert"
          className="mt-3 flex items-start gap-2 rounded-md border border-[#fecdca] bg-[#fffbfa] px-3 py-2.5 text-[13px] leading-5 text-[#b42318]"
        >
          <AlertTriangle className="mt-0.5 shrink-0" size={15} aria-hidden />
          <span>{error}</span>
        </div>
      )}

      <div className="mt-4 space-y-1.5 text-center text-[12px] leading-5 text-[#667085]">
        <p className="m-0">
          {copy.privacyPrefix}
          <a
            href={PRIVACY_POLICY_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#475467] underline underline-offset-2 transition-colors hover:text-[#155eef]"
          >
            {copy.privacyLinkText}
          </a>
          {copy.privacySuffix}
        </p>
        <p className="m-0 text-[#98a2b3]">
          {copy.openSourcePrefix}
          <a
            href={OPEN_SOURCE_DOCS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#667085] underline underline-offset-2 transition-colors hover:text-[#155eef]"
          >
            {copy.openSourceDocsLinkText}
          </a>
          {copy.openSourceConnector}
          <a
            href={OPEN_SOURCE_COMMUNITY_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#667085] underline underline-offset-2 transition-colors hover:text-[#155eef]"
          >
            {copy.openSourceCommunityLinkText}
          </a>
          {copy.openSourceSuffix}
        </p>
      </div>
    </form>
  );
}
