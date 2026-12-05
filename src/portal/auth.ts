// ─── Portal authentication (MOCK) ────────────────────────────────────
//
// ⚠️ Placeholder only. Everything here runs in the browser, so it protects nothing.
// The admin password hash comes from .env.local (see ADMIN_PASSWORD_HASH), and merchant logins come from the admin-managed
// merchant list in localStorage (src/data/merchants.ts). Replace signIn/getSession
// with a real auth backend before any real merchant or admin data is shown.

import { findMerchantByUsername, getMerchantById } from '../data/merchants';

export type Portal = 'merchant' | 'admin';

export interface Session {
  portal: Portal;
  username: string;
  /** Name to greet the user by: the business name for merchants. */
  displayName: string;
  /** Set for merchant sessions; the session ends if that merchant is removed or suspended. */
  merchantId?: string;
  signedInAt: string;
}

export type SignInResult =
  | { ok: true; session: Session }
  | { ok: false; reason: 'invalid' | 'suspended' };

const ADMIN_USERNAME = 'admin';

/**
 * The admin password is never in the repo (it's public). `.env.local` (git-ignored) holds
 * a PBKDF2-SHA256 hash, `pbkdf2-sha256:<iterations>:<salt b64>:<hash b64>`, made with
 * `node scripts/set-admin-password.mjs`. With no hash configured, admin sign-in is disabled.
 */
const ADMIN_PASSWORD_HASH: string = import.meta.env.VITE_ADMIN_PASSWORD_HASH ?? '';

const fromBase64 = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));

const verifyPasswordHash = async (password: string, stored: string): Promise<boolean> => {
  const [scheme, iterations, salt, expected] = stored.split(':');
  if (scheme !== 'pbkdf2-sha256' || !iterations || !salt || !expected || !crypto?.subtle) return false;
  try {
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
    const bits = new Uint8Array(
      await crypto.subtle.deriveBits(
        { name: 'PBKDF2', hash: 'SHA-256', salt: fromBase64(salt), iterations: Number(iterations) },
        key,
        256,
      ),
    );
    const want = fromBase64(expected);
    if (want.length !== bits.length) return false;
    let diff = 0;
    for (let i = 0; i < bits.length; i += 1) diff |= bits[i] ^ want[i];
    return diff === 0;
  } catch {
    return false;
  }
};

const storageKey = (portal: Portal) => `juno-portal-session:${portal}`;

/**
 * The current session for a portal, or null. Checks the tab (session) store, then the
 * remembered (local) store. A merchant session is only valid while that merchant exists and is active.
 */
export const getSession = (portal: Portal): Session | null => {
  try {
    const raw = sessionStorage.getItem(storageKey(portal)) ?? localStorage.getItem(storageKey(portal));
    if (!raw) return null;
    const session = JSON.parse(raw) as Session;
    if (session.portal !== portal || typeof session.username !== 'string') return null;
    if (portal === 'merchant') {
      const merchant = session.merchantId ? getMerchantById(session.merchantId) : undefined;
      if (!merchant || merchant.status !== 'active') return null;
      return { ...session, username: merchant.username, displayName: merchant.businessName };
    }
    return { ...session, displayName: session.displayName ?? session.username };
  } catch {
    return null;
  }
};

const check = async (portal: Portal, username: string, password: string): Promise<SignInResult> => {
  const signedInAt = new Date().toISOString();
  if (portal === 'admin') {
    const passwordOk = await verifyPasswordHash(password, ADMIN_PASSWORD_HASH);
    if (username.trim() !== ADMIN_USERNAME || !passwordOk) {
      return { ok: false, reason: 'invalid' };
    }
    return { ok: true, session: { portal, username: 'admin', displayName: 'Admin', signedInAt } };
  }
  const merchant = findMerchantByUsername(username);
  if (!merchant || merchant.password !== password) return { ok: false, reason: 'invalid' };
  // Only reveal suspension once the password is right.
  if (merchant.status !== 'active') return { ok: false, reason: 'suspended' };
  return {
    ok: true,
    session: { portal, username: merchant.username, displayName: merchant.businessName, merchantId: merchant.id, signedInAt },
  };
};

/**
 * Checks credentials for one portal. Merchant credentials never open the admin
 * portal and vice versa. `remember` keeps the session after the browser closes.
 */
export const signIn = async (
  portal: Portal,
  username: string,
  password: string,
  remember: boolean,
): Promise<SignInResult> => {
  // Simulated network latency so the loading state behaves like the real thing.
  await new Promise((resolve) => setTimeout(resolve, 650));
  const result = await check(portal, username, password);
  if (result.ok) {
    try {
      (remember ? localStorage : sessionStorage).setItem(storageKey(portal), JSON.stringify(result.session));
    } catch {
      // Storage unavailable (e.g. private mode). The sign-in then only lasts until navigation.
    }
  }
  return result;
};

export const signOut = (portal: Portal) => {
  try {
    sessionStorage.removeItem(storageKey(portal));
    localStorage.removeItem(storageKey(portal));
  } catch {
    // ignore
  }
};
