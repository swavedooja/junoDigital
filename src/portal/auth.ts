// ─── Portal authentication (MOCK) ────────────────────────────────────
//
// ⚠️ Placeholder only. Everything here runs in the browser, so it protects nothing.
// The admin login is hard-coded, and merchant logins come from the admin-managed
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

const ADMIN_CREDENTIALS = { username: 'admin', password: 'admin234' };

const storageKey = (portal: Portal) => `juno-portal-session:${portal}`;

/** Demo credentials, shown on the login page in local development only. */
export const getDemoCredentials = (portal: Portal) =>
  portal === 'admin' ? ADMIN_CREDENTIALS : { username: 'merchant', password: 'merchant234' };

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

const check = (portal: Portal, username: string, password: string): SignInResult => {
  const signedInAt = new Date().toISOString();
  if (portal === 'admin') {
    if (username.trim() !== ADMIN_CREDENTIALS.username || password !== ADMIN_CREDENTIALS.password) {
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
  const result = check(portal, username, password);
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
