// Local persistence. Nothing is written unless the user enables autosave or saves a session.
// UI preferences (language, theme, mode) are not client data and are always remembered.
import { decryptJSON, encryptJSON, type EncryptedPayload } from '@/lib/crypto';
import { createBlankSession } from './defaults';
import { SessionSchema, type Session } from './schema';

const K = {
  ui: 'rei:ui:v1',
  autosave: 'rei:autosave:v1',
  library: 'rei:sessions:v1',
};

export interface SavedSessionMeta {
  id: string;
  label: string;
  clientName: string | null;
  savedAt: string;
  isDemo: boolean;
  encrypted: boolean;
  proposalVersion: string;
}
interface SavedEntry extends SavedSessionMeta {
  payload: Session | EncryptedPayload;
}

const safeGet = (k: string) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const safeSet = (k: string, v: string) => {
  try {
    localStorage.setItem(k, v);
    return true;
  } catch {
    return false;
  }
};

export function loadUi<T>(): Partial<T> | null {
  const raw = safeGet(K.ui);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}
export const saveUi = (ui: unknown) => safeSet(K.ui, JSON.stringify(ui));

export function loadAutosave(): Session | null {
  const raw = safeGet(K.autosave);
  if (!raw) return null;
  return parseSession(raw).session;
}
export const writeAutosave = (s: Session) => safeSet(K.autosave, JSON.stringify(s));
export const clearAutosave = () => {
  try {
    localStorage.removeItem(K.autosave);
  } catch {
    /* ignore */
  }
};

function readLibrary(): SavedEntry[] {
  const raw = safeGet(K.library);
  if (!raw) return [];
  try {
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}
const writeLibrary = (entries: SavedEntry[]) => safeSet(K.library, JSON.stringify(entries));

export function listSessions(): SavedSessionMeta[] {
  return readLibrary()
    .map(({ payload: _p, ...meta }) => meta)
    .sort((a, b) => b.savedAt.localeCompare(a.savedAt));
}

export async function saveSession(s: Session, opts: { passphrase?: string } = {}) {
  const entries = readLibrary().filter((e) => e.id !== s.meta.id);
  const clientName = typeof s.assessment.companyName?.value === 'string' ? s.assessment.companyName.value : null;
  const payload = opts.passphrase ? await encryptJSON(s, opts.passphrase) : s;
  entries.push({
    id: s.meta.id,
    label: s.meta.label || clientName || 'Sesión',
    clientName,
    savedAt: new Date().toISOString(),
    isDemo: s.meta.isDemo,
    encrypted: !!opts.passphrase,
    proposalVersion: s.meta.proposalVersion,
    payload,
  });
  return writeLibrary(entries);
}

export async function openSession(id: string, passphrase?: string): Promise<Session> {
  const e = readLibrary().find((x) => x.id === id);
  if (!e) throw new Error('not-found');
  const data = e.encrypted ? await decryptJSON(e.payload as EncryptedPayload, passphrase ?? '') : e.payload;
  const parsed = parseSession(JSON.stringify(data));
  if (!parsed.session) throw new Error(parsed.error ?? 'invalid');
  return parsed.session;
}

export function deleteSession(id: string) {
  writeLibrary(readLibrary().filter((e) => e.id !== id));
}

export function isEncrypted(id: string) {
  return !!readLibrary().find((x) => x.id === id)?.encrypted;
}

/** Deep-merge unknown input over a blank session, then validate. Tolerates older/partial files. */
function deepMerge(base: unknown, over: unknown): unknown {
  if (Array.isArray(base) || Array.isArray(over)) return over ?? base;
  if (base && typeof base === 'object' && over && typeof over === 'object') {
    const out: Record<string, unknown> = { ...(base as Record<string, unknown>) };
    for (const [k, v] of Object.entries(over as Record<string, unknown>)) out[k] = k in out ? deepMerge(out[k], v) : v;
    return out;
  }
  return over === undefined ? base : over;
}

export function parseSession(raw: string): { session: Session | null; error?: string } {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return { session: null, error: 'JSON inválido' };
  }
  // Accept full export files ({ app, exportedAt, session }) as well as bare sessions.
  if (data && typeof data === 'object' && 'session' in (data as Record<string, unknown>)) data = (data as Record<string, unknown>).session;
  const direct = SessionSchema.safeParse(data);
  if (direct.success) return { session: direct.data };
  const merged = SessionSchema.safeParse(deepMerge(createBlankSession(), data));
  if (merged.success) return { session: merged.data };
  const issue = merged.error.issues[0];
  return { session: null, error: `${issue?.path.join('.')}: ${issue?.message}` };
}
