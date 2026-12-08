import type { Page } from '@playwright/test';

type ReiState = {
  loadDemo: (m?: 'replace' | 'fillPending') => void;
  newSession: () => void;
  setUi: (p: Record<string, unknown>) => void;
  ui: { sectionId: string; mode: string; lang: string };
  session: Record<string, unknown>;
};
declare global {
  interface Window {
    __rei: { getState: () => ReiState };
  }
}

export async function open(page: Page, opts: { demo?: boolean; blank?: boolean; section?: string; mode?: 'presentation' | 'consulting'; lang?: 'es' | 'en' } = {}) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.goto('./');
  await page.waitForFunction(() => !!window.__rei);
  await page.evaluate(
    ({ demo, blank, section, mode, lang }) => {
      const st = window.__rei.getState();
      if (blank) st.newSession();
      if (demo) st.loadDemo('replace');
      st.setUi({ sectionId: section ?? 'intro', mode: mode ?? 'consulting', lang: lang ?? 'es', persistence: 'ephemeral' });
    },
    { demo: !!opts.demo, blank: !!opts.blank, section: opts.section, mode: opts.mode, lang: opts.lang },
  );
  return errors;
}

export const currentSection = (page: Page) => page.evaluate(() => window.__rei.getState().ui.sectionId);
