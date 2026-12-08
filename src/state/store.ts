// Global state (Zustand + Immer). Presentation Mode and Consulting Mode read and write the
// same store, so both always show the same information.
import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import { MODULE_BY_AGENT, type Tier } from '@/config/modules';
import type { AgentId } from '@/config/agents';
import type { SecurityLevel } from '@/config/security';
import type { Lang } from '@/lib/format';
import { toggleModule } from '@/engine/proposal';
import { controlsForLevel, createBlankSession, createDemoSession, createSampleClientSession, fillPendingWithDemo, modulesForTier } from './defaults';
import type { DataStatus, Session, Tracked } from './schema';
import { clearAutosave, loadAutosave, loadUi, saveUi, writeAutosave } from './storage';

export type Mode = 'presentation' | 'consulting';
export type Persistence = 'ephemeral' | 'autosave';

export interface UiPrefs {
  lang: Lang;
  theme: 'dark' | 'light';
  mode: Mode;
  sectionId: string;
  sidebarOpen: boolean;
  showDetails: boolean;
  persistence: Persistence;
}

export const DEFAULT_UI: UiPrefs = {
  lang: 'es',
  theme: 'dark',
  mode: 'presentation',
  sectionId: 'intro',
  sidebarOpen: false,
  showDetails: false,
  persistence: 'ephemeral',
};

export interface AppState {
  session: Session;
  ui: UiPrefs;
  /** Unsaved changes in an ephemeral session. */
  dirty: boolean;
  mutate: (fn: (s: Session) => void) => void;
  setUi: (patch: Partial<UiPrefs>) => void;
  setField: (id: string, value: Tracked['value']) => void;
  setFieldStatus: (id: string, status: DataStatus) => void;
  loadDemo: (mode?: 'replace' | 'fillPending') => void;
  loadSampleClient: () => void;
  newSession: (label?: string) => void;
  replaceSession: (s: Session) => void;
  setTier: (t: Tier) => void;
  setModule: (id: string, on: boolean) => void;
  setAgent: (id: AgentId, on: boolean) => void;
  setSecurityLevel: (level: SecurityLevel) => void;
  markSaved: () => void;
}

const initialUi: UiPrefs = { ...DEFAULT_UI, ...(loadUi<UiPrefs>() ?? {}) };
// First visit opens the fictitious sample client (demo purposes); "Nuevo cliente" starts a blank session.
const initialSession = (initialUi.persistence === 'autosave' && loadAutosave()) || createSampleClientSession();

const touch = (s: Session) => {
  s.meta.updatedAt = new Date().toISOString();
};

export const useApp = create<AppState>()(
  immer((set) => ({
    session: initialSession,
    ui: initialUi,
    dirty: false,
    mutate: (fn) =>
      set((st) => {
        fn(st.session);
        touch(st.session);
        st.dirty = true;
      }),
    setUi: (patch) =>
      set((st) => {
        Object.assign(st.ui, patch);
      }),
    setField: (id, value) =>
      set((st) => {
        const cur = st.session.assessment[id] ?? { value: null, status: 'pending' };
        const empty = value === null || (typeof value === 'string' && value.trim() === '') || (Array.isArray(value) && value.length === 0);
        let status: DataStatus = cur.status;
        if (empty) status = 'pending';
        else if (cur.status === 'pending' || cur.status === 'demo') status = 'estimate';
        st.session.assessment[id] = { ...cur, value: empty ? null : value, status };
        touch(st.session);
        st.dirty = true;
      }),
    setFieldStatus: (id, status) =>
      set((st) => {
        const cur = st.session.assessment[id] ?? { value: null, status: 'pending' };
        st.session.assessment[id] = { ...cur, status, value: status === 'pending' ? null : cur.value };
        touch(st.session);
        st.dirty = true;
      }),
    loadDemo: (mode = 'replace') =>
      set((st) => {
        if (mode === 'replace') st.session = createDemoSession();
        else {
          fillPendingWithDemo(st.session);
          touch(st.session);
        }
        st.dirty = true;
      }),
    loadSampleClient: () =>
      set((st) => {
        st.session = createSampleClientSession();
        st.dirty = false;
      }),
    newSession: (label = '') =>
      set((st) => {
        st.session = createBlankSession(label);
        st.dirty = false;
      }),
    replaceSession: (s) =>
      set((st) => {
        st.session = s;
        st.dirty = false;
      }),
    setTier: (t) =>
      set((st) => {
        st.session.proposal.tier = t;
        st.session.proposal.modules = modulesForTier(t);
        touch(st.session);
        st.dirty = true;
      }),
    setModule: (id, on) =>
      set((st) => {
        st.session.proposal.modules = toggleModule(st.session.proposal.modules, id, on);
        st.session.proposal.tier = 'custom';
        // If the result matches a tier exactly, name it.
        for (const t of ['austere', 'essential', 'professional', 'enterprise'] as Tier[]) {
          const m = modulesForTier(t);
          if (Object.keys(m).every((k) => !!m[k] === !!st.session.proposal.modules[k])) st.session.proposal.tier = t;
        }
        touch(st.session);
        st.dirty = true;
      }),
    setAgent: (id, on) => useApp.getState().setModule(MODULE_BY_AGENT[id].id, on),
    setSecurityLevel: (level: SecurityLevel) =>
      set((st) => {
        st.session.security.level = level;
        st.session.security.controls = controlsForLevel(level);
        touch(st.session);
        st.dirty = true;
      }),
    markSaved: () =>
      set((st) => {
        st.dirty = false;
      }),
  })),
);

// Persistence side effects.
let autosaveTimer: ReturnType<typeof setTimeout> | undefined;
useApp.subscribe((st, prev) => {
  if (st.ui !== prev.ui) saveUi(st.ui);
  if (st.ui.persistence === 'ephemeral' && prev.ui.persistence === 'autosave') clearAutosave();
  if (st.ui.persistence === 'autosave' && (st.session !== prev.session || st.ui.persistence !== prev.ui.persistence)) {
    clearTimeout(autosaveTimer);
    autosaveTimer = setTimeout(() => {
      writeAutosave(useApp.getState().session);
      useApp.setState({ dirty: false });
    }, 600);
  }
});

export const getSession = () => useApp.getState().session;
