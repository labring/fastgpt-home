import {
  CONTACT_OPTIONS,
  INITIAL_CONTACT_FORM,
  type ContactFormValues
} from '@/components/contact/contactCopy';
import { isValidEmail } from '@/lib/contactSubmission';

export const CONTACT_FORM_STORAGE_KEY = 'fastgpt_contact_form_draft';

const CONTACT_FORM_FIELDS: readonly (keyof ContactFormValues)[] = [
  'name',
  'phone',
  'email',
  'company',
  'consultationTopic',
  'notes'
];

const VALID_CONSULTATION_TOPICS: ReadonlySet<string> = new Set(CONTACT_OPTIONS.consultationTopic);

function getStorage(): Storage | null {
  if (typeof window === 'undefined') return null;

  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function normalizeContactFormDraft(value: unknown): ContactFormValues | null {
  if (!isRecord(value)) return null;

  let hasRecognizedField = false;
  const draft: ContactFormValues = { ...INITIAL_CONTACT_FORM };

  for (const field of CONTACT_FORM_FIELDS) {
    if (!(field in value)) continue;
    if (typeof value[field] !== 'string') return null;
    hasRecognizedField = true;
    draft[field] = value[field];
  }

  if (!hasRecognizedField) return null;

  if (draft.consultationTopic && !VALID_CONSULTATION_TOPICS.has(draft.consultationTopic)) {
    draft.consultationTopic = '';
  }

  // Migrate legacy drafts where an email was stored in the combined contact field.
  if (draft.phone && !draft.email && isValidEmail(draft.phone)) {
    draft.email = draft.phone.trim();
    draft.phone = '';
  }

  return draft;
}

export function readContactFormDraftSnapshot(): string | null {
  try {
    return getStorage()?.getItem(CONTACT_FORM_STORAGE_KEY) ?? null;
  } catch {
    return null;
  }
}

export function readContactFormDraft(): ContactFormValues | null {
  const raw = readContactFormDraftSnapshot();
  if (!raw) return null;

  try {
    const parsed: unknown = JSON.parse(raw);
    return normalizeContactFormDraft(parsed);
  } catch {
    return null;
  }
}

export function writeContactFormDraft(values: ContactFormValues): void {
  const storage = getStorage();
  if (!storage) return;

  try {
    storage.setItem(CONTACT_FORM_STORAGE_KEY, JSON.stringify(values));
  } catch {
    // Form input must continue to work when localStorage is unavailable.
  }
}

export function clearContactFormDraft(): void {
  const storage = getStorage();
  if (!storage) return;

  try {
    storage.removeItem(CONTACT_FORM_STORAGE_KEY);
  } catch {
    // Ignore cleanup failures so a successful submission is still displayed.
  }
}
