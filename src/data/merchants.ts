import { createLocalStore, newId } from './localStore';

// ─── Merchants (restaurant partners with Merchant Portal logins) ─────
//
// ⚠️ Mock: passwords are stored in plain text in the browser. A real backend
// must hash them server-side and never send them back to the admin UI.

export type MerchantStatus = 'active' | 'suspended';

export interface Merchant {
  id: string;
  businessName: string;
  city: string;
  contactName: string;
  phone: string;
  email: string;
  username: string;
  password: string;
  status: MerchantStatus;
  createdAt: string;
  updatedAt: string;
}

/** What the admin form edits. `password` empty on update means "keep the current one". */
export type MerchantInput = Omit<Merchant, 'id' | 'createdAt' | 'updatedAt'>;

const now = () => new Date().toISOString();

const seed = (): Merchant[] => {
  const t = now();
  const base = { contactName: '', phone: '', email: '', createdAt: t, updatedAt: t };
  return [
    // Keeps the original demo login (merchant / merchant234) working.
    { ...base, id: newId(), businessName: 'Demo Restaurant', city: 'Nagpur', username: 'merchant', password: 'merchant234', status: 'active' },
    { ...base, id: newId(), businessName: 'Sample Cloud Kitchen', city: 'Pune', username: 'samplekitchen', password: 'kitchen2026', status: 'active' },
    { ...base, id: newId(), businessName: 'Sample Café', city: 'Amravati', username: 'samplecafe', password: 'cafe2026', status: 'suspended' },
  ];
};

const store = createLocalStore<Merchant[]>('juno-merchants:v1', seed);

export const useMerchants = store.useValue;
export const getMerchants = store.read;
export const getMerchantById = (id: string) => store.read().find((m) => m.id === id);

// ── Validation ───────────────────────────────────────────────────────

export const USERNAME_RULE = '3–30 characters: lowercase letters, numbers, dots, dashes or underscores. Must start with a letter or number.';
export const PASSWORD_MIN = 8;

const USERNAME_RE = /^[a-z0-9][a-z0-9._-]{2,29}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?[0-9][0-9 -]{8,15}[0-9]$/;

export type MerchantErrors = Partial<Record<keyof MerchantInput, string>>;

export const validateMerchant = (input: MerchantInput, editingId?: string): MerchantErrors => {
  const errors: MerchantErrors = {};
  if (!input.businessName.trim()) errors.businessName = 'Enter the business name';
  else if (input.businessName.trim().length > 80) errors.businessName = 'Keep it under 80 characters';

  const username = input.username.trim().toLowerCase();
  if (!username) errors.username = 'Choose a username';
  else if (!USERNAME_RE.test(username)) errors.username = USERNAME_RULE;
  else if (store.read().some((m) => m.username === username && m.id !== editingId)) {
    errors.username = 'Another merchant already uses this username';
  }

  const passwordRequired = !editingId;
  if (passwordRequired && !input.password) errors.password = 'Set a password';
  else if (input.password && input.password.length < PASSWORD_MIN) errors.password = `Use at least ${PASSWORD_MIN} characters`;
  else if (input.password && /\s/.test(input.password)) errors.password = 'Passwords can’t contain spaces';
  else if (input.password.length > 64) errors.password = 'Keep it under 64 characters';

  if (input.email.trim() && !EMAIL_RE.test(input.email.trim())) errors.email = 'Enter a valid email address';
  if (input.phone.trim() && !PHONE_RE.test(input.phone.trim())) errors.phone = 'Enter a valid phone number';
  return errors;
};

/** A readable random password without look-alike characters (no 0/O, 1/l/I). */
export const generatePassword = (length = 12): string => {
  const chars = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const values = new Uint32Array(length);
  crypto.getRandomValues(values);
  return Array.from(values, (v) => chars[v % chars.length]).join('');
};

// ── Mutations (async so a backend can replace them without UI changes) ──

const clean = (input: MerchantInput): MerchantInput => ({
  ...input,
  businessName: input.businessName.trim(),
  city: input.city.trim(),
  contactName: input.contactName.trim(),
  phone: input.phone.trim(),
  email: input.email.trim(),
  username: input.username.trim().toLowerCase(),
});

export const createMerchant = async (input: MerchantInput): Promise<Merchant> => {
  const t = now();
  const merchant: Merchant = { ...clean(input), id: newId(), createdAt: t, updatedAt: t };
  store.write([merchant, ...store.read()]);
  return merchant;
};

export const updateMerchant = async (id: string, input: MerchantInput): Promise<Merchant> => {
  const existing = getMerchantById(id);
  if (!existing) throw new Error('This merchant no longer exists.');
  const cleaned = clean(input);
  const updated: Merchant = {
    ...existing,
    ...cleaned,
    password: cleaned.password || existing.password,
    updatedAt: now(),
  };
  store.write(store.read().map((m) => (m.id === id ? updated : m)));
  return updated;
};

export const deleteMerchant = async (id: string): Promise<void> => {
  store.write(store.read().filter((m) => m.id !== id));
};

/** Used by Merchant Portal sign-in. Username match is case-insensitive. */
export const findMerchantByUsername = (username: string) =>
  store.read().find((m) => m.username === username.trim().toLowerCase());
