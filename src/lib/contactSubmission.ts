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
  bodyTimeoutMs?: number;
}

export interface ResolvedCrmSubmitError {
  message: string;
  invalidPhone: boolean;
}

interface CrmErrorResponseLike {
  status?: number;
  json?: () => Promise<unknown>;
}

/**
 * Accept domestic/international E.164 phone numbers, mainland area-code
 * landlines, 00-prefixed international dialing numbers, 400 numbers, or email
 * addresses. Mirrors CRM backend `_is_valid_contact` rules so valid inputs are
 * neither blocked on the client nor rejected with 422 on submit.
 */
export function isValidContact(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (EMAIL_PATTERN.test(trimmed)) return true;

  const normalizedPhone = trimmed.replace(/＋/g, '+').replace(PHONE_SEPARATOR_PATTERN, '');
  return (
    INTERNATIONAL_PHONE_PATTERN.test(normalizedPhone) ||
    LANDLINE_OR_IDD_PHONE_PATTERN.test(normalizedPhone)
  );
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

function parseCrmDetail(payload: unknown): { detail: string; targetsPhoneField: boolean } {
  if (!payload || typeof payload !== 'object') {
    return { detail: '', targetsPhoneField: false };
  }

  const rawDetail = (payload as { detail?: unknown }).detail;
  if (typeof rawDetail === 'string') {
    const detail = rawDetail.trim();
    return {
      detail,
      targetsPhoneField: detail.includes('手机号或邮箱')
    };
  }

  if (Array.isArray(rawDetail)) {
    const targetsPhoneField = rawDetail.some((item) => {
      if (!item || typeof item !== 'object') return false;
      const loc = (item as { loc?: unknown }).loc;
      return (
        Array.isArray(loc) && loc.some((segment) => segment === 'phone' || segment === 'contact')
      );
    });
    return { detail: '', targetsPhoneField };
  }

  return { detail: '', targetsPhoneField: false };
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
    return { message: options.genericError, invalidPhone: false };
  }

  const isSimplifiedChinese = options.locale === 'zh';
  const payload = await readJsonWithTimeout(
    response,
    options.bodyTimeoutMs ?? CRM_ERROR_BODY_TIMEOUT_MS
  );
  const { detail, targetsPhoneField } = parseCrmDetail(payload);

  if (status === 429) {
    return {
      message: isSimplifiedChinese && detail ? detail : options.rateLimitError,
      invalidPhone: false
    };
  }

  if (targetsPhoneField) {
    return {
      message: isSimplifiedChinese && detail ? detail : options.phoneError,
      invalidPhone: true
    };
  }

  return {
    message: isSimplifiedChinese && detail ? detail : options.genericError,
    invalidPhone: false
  };
}
