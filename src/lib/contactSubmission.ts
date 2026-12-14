const INTERNATIONAL_PHONE_PATTERN = /^\+?[1-9]\d{6,14}$/;
const LANDLINE_OR_IDD_PHONE_PATTERN = /^(?:00[1-9]\d{6,14}|0[1-9]\d{8,11})$/;
const PHONE_SEPARATOR_PATTERN = /[\s\-().（）－]+/g;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const CRM_ERROR_BODY_TIMEOUT_MS = 1_500;

export class CrmSubmitError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CrmSubmitError';
  }
}

export interface CrmErrorCopy {
  locale: string;
  genericError: string;
  rateLimitError: string;
  phoneError: string;
  emailError?: string;
  bodyTimeoutMs?: number;
}

export interface ResolvedCrmSubmitError {
  message: string;
  invalidPhone: boolean;
  invalidEmail: boolean;
}

interface CrmErrorResponseLike {
  status?: number;
  json?: () => Promise<unknown>;
}

/**
 * Accept domestic/international E.164 phone numbers, mainland area-code
 * landlines, 00-prefixed international dialing numbers, and 400 numbers.
 * Mirrors CRM backend `_is_valid_phone` rules so valid inputs are neither
 * blocked on the client nor rejected with 422 on submit.
 */
export function isValidPhone(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;

  const normalizedPhone = trimmed.replace(/＋/g, '+').replace(PHONE_SEPARATOR_PATTERN, '');
  return (
    INTERNATIONAL_PHONE_PATTERN.test(normalizedPhone) ||
    LANDLINE_OR_IDD_PHONE_PATTERN.test(normalizedPhone)
  );
}

/**
 * Accept standard email addresses for the optional email field.
 * Mirrors CRM backend `_EMAIL_PATTERN`.
 */
export function isValidEmail(value: string): boolean {
  return EMAIL_PATTERN.test(value.trim());
}

async function readJsonWithTimeout(
  response: CrmErrorResponseLike,
  timeoutMs: number
): Promise<unknown> {
  if (typeof response.json !== 'function') return null;

  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<null>((resolve) => {
    timeoutId = setTimeout(() => resolve(null), timeoutMs);
  });

  try {
    return await Promise.race([
      Promise.resolve()
        .then(() => response.json?.())
        .catch(() => null),
      timeoutPromise
    ]);
  } finally {
    if (timeoutId !== undefined) clearTimeout(timeoutId);
  }
}

/**
 * Resolve a user-facing error message from a failed CRM submission response.
 * Only 422/429 responses attempt a bounded JSON read so 5xx/proxy stalls still
 * settle immediately without blocking retry.
 */
export async function resolveCrmSubmitError(
  response: CrmErrorResponseLike,
  options: CrmErrorCopy
): Promise<ResolvedCrmSubmitError> {
  const status = response.status;
  if (status !== 422 && status !== 429) {
    return { message: options.genericError, invalidPhone: false, invalidEmail: false };
  }

  const isSimplifiedChinese = options.locale === 'zh';
  const payload = await readJsonWithTimeout(
    response,
    options.bodyTimeoutMs ?? CRM_ERROR_BODY_TIMEOUT_MS
  );
  const rawDetail =
    payload && typeof payload === 'object' ? (payload as { detail?: unknown }).detail : undefined;
  const detail = typeof rawDetail === 'string' ? rawDetail.trim() : '';

  if (status === 429) {
    return {
      message: isSimplifiedChinese && detail ? detail : options.rateLimitError,
      invalidPhone: false,
      invalidEmail: false
    };
  }

  let invalidPhone = false;
  let invalidEmail = false;
  if (detail) {
    invalidPhone = detail.includes('手机号') || detail.includes('电话');
    invalidEmail = !invalidPhone && detail.includes('邮箱');
  } else if (Array.isArray(rawDetail)) {
    for (const item of rawDetail) {
      if (!item || typeof item !== 'object') continue;
      const loc = (item as { loc?: unknown }).loc;
      if (!Array.isArray(loc)) continue;
      if (loc.includes('phone') || loc.includes('contact')) invalidPhone = true;
      if (loc.includes('email')) invalidEmail = true;
    }
  }

  const fallbackMessage = invalidPhone
    ? options.phoneError
    : invalidEmail
    ? options.emailError || options.genericError
    : options.genericError;

  return {
    message: isSimplifiedChinese && detail ? detail : fallbackMessage,
    invalidPhone,
    invalidEmail
  };
}
