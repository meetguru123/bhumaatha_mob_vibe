import { createMMKV } from 'react-native-mmkv';
import { supabase } from './supabase';
import { STORE_API_URL, STORE_PUBLISHABLE_KEY } from '../config/store';

/**
 * Tiny client for the BHUMATA store backend.
 * Signed-in app users get a store token automatically: their Supabase session is exchanged
 * for a Medusa customer token (POST /auth/customer/supabase), and a customer record is created
 * on first use. No second login.
 */

const storage = createMMKV({ id: 'bhumata-store' });
const TOKEN_KEY = 'medusa_token';

export class StoreError extends Error {
  status: number;
  type?: string;
  constructor(message: string, status: number, type?: string) {
    super(message);
    this.status = status;
    this.type = type;
  }
}

export class NotSignedInError extends StoreError {
  constructor() {
    super('Please sign in to continue.', 401, 'not_signed_in');
  }
}

type Claims = { actor_id?: string; exp?: number; user_metadata?: Record<string, string | null> };

const decode = (token: string): Claims => {
  try {
    const part = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = part + '='.repeat((4 - (part.length % 4)) % 4);
    return JSON.parse((globalThis as unknown as { atob: (s: string) => string }).atob(padded));
  } catch {
    return {};
  }
};

const isUsable = (token: string | undefined): token is string => {
  if (!token) return false;
  const c = decode(token);
  return !!c.actor_id && !!c.exp && c.exp * 1000 > Date.now() + 60_000;
};

let inflight: Promise<string> | null = null;

async function raw<T>(method: string, path: string, body?: unknown, token?: string): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30_000);
  try {
    const res = await fetch(`${STORE_API_URL}${path}`, {
      method,
      headers: {
        'content-type': 'application/json',
        'x-publishable-api-key': STORE_PUBLISHABLE_KEY,
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
    const text = await res.text();
    const json = text ? JSON.parse(text) : {};
    if (!res.ok) {
      throw new StoreError(json.message ?? `Request failed (${res.status})`, res.status, json.type);
    }
    return json as T;
  } catch (e) {
    if (e instanceof StoreError) throw e;
    if ((e as Error).name === 'AbortError') throw new StoreError('The store is taking too long to respond. Check your internet and try again.', 0, 'timeout');
    throw new StoreError("Couldn't reach the store. Check your internet and try again.", 0, 'network');
  } finally {
    clearTimeout(timer);
  }
}

async function exchangeSession(): Promise<string> {
  const { data } = await supabase.auth.getSession();
  const session = data.session;
  if (!session) throw new NotSignedInError();

  let { token } = await raw<{ token: string }>('POST', '/auth/customer/supabase', { access_token: session.access_token });
  if (!decode(token).actor_id) {
    const user = session.user;
    const meta = user.user_metadata ?? {};
    const phone = (user.phone ?? '').replace(/\D/g, '');
    const [first, ...rest] = String(meta.full_name ?? meta.first_name ?? '').trim().split(/\s+/);
    await raw('POST', '/store/customers', {
      // Phone-only accounts get a stable placeholder email; it is never shown or mailed.
      email: user.email ?? `${phone || user.id}@phone.bhumata.app`,
      first_name: first || (meta.first_name as string) || 'BHUMATA',
      last_name: rest.join(' ') || (meta.last_name as string) || 'member',
      phone: phone ? `+${phone}` : undefined,
    }, token);
    ({ token } = await raw<{ token: string }>('POST', '/auth/token/refresh', undefined, token));
  }
  storage.set(TOKEN_KEY, token);
  return token;
}

/** A valid customer token, exchanging the Supabase session when needed. */
export async function getCustomerToken(): Promise<string> {
  const cached = storage.getString(TOKEN_KEY);
  if (isUsable(cached)) return cached;
  if (!inflight) inflight = exchangeSession().finally(() => { inflight = null; });
  return inflight;
}

export function clearStoreSession() {
  storage.remove(TOKEN_KEY);
}

export const getCustomerId = (): string | undefined => decode(storage.getString(TOKEN_KEY) ?? '').actor_id;

/** Public request (catalog, farms…). */
export function storeGet<T>(path: string): Promise<T> {
  return raw<T>('GET', path);
}

/** Request as the signed-in customer. Retries once with a fresh token if it was rejected. */
/**
 * Medusa locks a cart while it changes it, so two writes to the same cart at once
 * make the second fail ("Failed to acquire lock"). Cart and payment writes therefore
 * run one at a time, in the order they were made.
 */
let cartWriteQueue: Promise<unknown> = Promise.resolve();
const isCartWrite = (method: string, path: string) =>
  method !== 'GET' && (path.startsWith('/store/carts') || path.startsWith('/store/payment-collections'));

export function storeAuth<T>(method: 'GET' | 'POST' | 'DELETE', path: string, body?: unknown): Promise<T> {
  if (!isCartWrite(method, path)) return sendAuthed<T>(method, path, body);
  const run = cartWriteQueue.then(() => sendAuthed<T>(method, path, body));
  cartWriteQueue = run.catch(() => undefined);
  return run;
}

async function sendAuthed<T>(method: 'GET' | 'POST' | 'DELETE', path: string, body?: unknown): Promise<T> {
  const token = await getCustomerToken();
  try {
    return await raw<T>(method, path, body, token);
  } catch (e) {
    if (e instanceof StoreError && e.status === 401) {
      clearStoreSession();
      return raw<T>(method, path, body, await getCustomerToken());
    }
    throw e;
  }
}

// A signed-out app user must never keep someone else's store token.
supabase.auth.onAuthStateChange(event => {
  if (event === 'SIGNED_OUT') clearStoreSession();
});
