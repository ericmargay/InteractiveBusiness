import { expect, test } from '@playwright/test';
import { currentSection, open } from './helpers';

const SECTION_IDS = ['intro', 'diagnosis', 'opportunities', 'architecture', 'agents', 'demo', 'infrastructure', 'comparison', 'financial', 'roi', 'intelligence', 'security', 'implementation', 'proposal', 'summary'];

test('every section renders without errors (demo scenario, both modes)', async ({ page }) => {
  test.setTimeout(180_000);
  const errors = await open(page, { demo: true });
  for (const mode of ['consulting', 'presentation'] as const) {
    for (const id of SECTION_IDS) {
      await page.evaluate(({ id, mode }) => window.__rei.getState().setUi({ sectionId: id, mode }), { id, mode });
      const sec = page.locator(`main [data-section="${id}"]`);
      await expect(sec.locator('h1').first()).toBeVisible({ timeout: 15_000 });
      await expect(sec.getByText('Esta sección encontró un error')).toHaveCount(0);
      await page.waitForTimeout(250);
    }
  }
  expect(errors.filter((e) => !/WebGL|GPU|three|maplibre.*(webgl|context)/i.test(e))).toEqual([]);
});

test('blank session never shows financial results from unknown data', async ({ page }) => {
  await open(page, { blank: true, section: 'financial' });
  await expect(page.getByText('Faltan datos para calcular este resultado')).toBeVisible();
});

test('demo scenario reproduces the validation table (moderate: +57.9%, 5.7 months)', async ({ page }) => {
  await open(page, { demo: true, section: 'financial' });
  await expect(page.getByText('+57.9%').first()).toBeVisible();
  await expect(page.getByText('5.7 meses').first()).toBeVisible();
  await expect(page.getByText('−21.1%').first()).toBeVisible();
  await expect(page.getByText('+215.8%').first()).toBeVisible();
});

test('presentation mode: keyboard navigation', async ({ page }) => {
  await open(page, { mode: 'presentation' });
  await page.locator('main').click({ position: { x: 5, y: 5 } });
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => currentSection(page)).toBe('diagnosis');
  await page.keyboard.press('End');
  await expect.poll(() => currentSection(page)).toBe('summary');
  await page.keyboard.press('Home');
  await expect.poll(() => currentSection(page)).toBe('intro');
  await expect(page).toHaveURL(/#\/intro$/);
});

test('on-screen navigation and hash routing', async ({ page }) => {
  await open(page, { section: 'intro' });
  await page.getByRole('button', { name: /Siguiente/ }).click();
  await expect.poll(() => currentSection(page)).toBe('diagnosis');
  await page.goto('./#/roi');
  await expect.poll(() => currentSection(page)).toBe('roi');
});

test('language switch to English', async ({ page }) => {
  await open(page, { demo: true, section: 'roi' });
  await page.getByRole('button', { name: 'Idioma / Language' }).click();
  await expect(page.getByText('When it pays back and what it returns')).toBeVisible();
});

test('editing a pending field marks it as a client estimate', async ({ page }) => {
  await open(page, { blank: true, section: 'financial' });
  const input = page.getByRole('textbox', { name: 'Prospectos recibidos al mes' }).first();
  await input.fill('800');
  await input.blur();
  const status = await page.evaluate(() => (window.__rei.getState().session as { assessment: Record<string, { value: unknown; status: string }> }).assessment.monthlyLeads);
  expect(status).toEqual({ value: 800, status: 'estimate' });
});

test('scope ladder shows the most austere version price', async ({ page }) => {
  await open(page, { demo: true, section: 'proposal' });
  await expect(page.getByText(/Austera/).first()).toBeVisible();
  await expect(page.getByText(/\$50,000/).first()).toBeVisible();
});

test('exports: JSON configuration includes version, currency and disclaimers', async ({ page }) => {
  await open(page, { demo: true, section: 'summary' });
  await page.getByRole('button', { name: 'Exportar' }).first().click();
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('menuitem', { name: /Configuración completa/ }).click()]);
  const path = await download.path();
  const fs = await import('node:fs/promises');
  const json = JSON.parse(await fs.readFile(path!, 'utf8'));
  expect(json.proposalVersion).toBe('1.0');
  expect(json.currency).toBe('MXN');
  expect(json.disclaimers.length).toBeGreaterThan(3);
  expect(json.session.assessment.monthlyLeads.value).toBe(500);
});

test('exports: PDF and CSV downloads', async ({ page }) => {
  await open(page, { demo: true, section: 'summary' });
  await page.getByRole('button', { name: 'Exportar' }).first().click();
  const [pdf] = await Promise.all([page.waitForEvent('download'), page.getByRole('menuitem', { name: /PDF/ }).click()]);
  const fs = await import('node:fs/promises');
  const head = (await fs.readFile((await pdf.path())!)).subarray(0, 5).toString();
  expect(head).toBe('%PDF-');
  await page.getByRole('button', { name: 'Exportar' }).first().click();
  const [csv] = await Promise.all([page.waitForEvent('download'), page.getByRole('menuitem', { name: /Resumen financiero/ }).click()]);
  const text = await fs.readFile((await csv.path())!, 'utf8');
  expect(text).toContain('ROI (%)');
  expect(text).toContain('57.9');
});

test('works offline once loaded (service worker)', async ({ page, context }) => {
  await page.goto('./');
  await page.waitForFunction(async () => !!(await navigator.serviceWorker?.ready));
  await page.reload();
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  // Visit lazy chunks once so they are cached, then go offline.
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('main h1').first()).toBeVisible();
  await page.evaluate(() => window.__rei.getState().setUi({ sectionId: 'roi' }));
  await expect(page.locator('main h1').first()).toBeVisible();
  await context.setOffline(false);
});

test('first visit opens the fictitious sample client (Tultitlán–Cuautitlán)', async ({ page }) => {
  await page.goto('./');
  await page.waitForFunction(() => !!window.__rei);
  await page.evaluate(() => window.__rei.getState().setUi({ sectionId: 'summary', mode: 'presentation' }));
  await expect(page.getByRole('heading', { name: /Inmobiliaria Horizonte Norte \(ficticia\)/ })).toBeVisible();
  await page.evaluate(() => window.__rei.getState().setUi({ sectionId: 'financial', mode: 'consulting' }));
  await expect(page.getByText('Desde la propuesta').first()).toBeVisible();
});

test('presentation mode shows only the logo and the presentation (no tools)', async ({ page }) => {
  await open(page, { mode: 'presentation', section: 'summary' });
  await expect(page.getByText('Real Estate Intelligence').first()).toBeVisible();
  for (const name of ['Exportar', 'Tema', 'Idioma / Language', 'Sesión', 'Moneda']) await expect(page.getByRole('button', { name, exact: true })).toHaveCount(0);
  await expect(page.getByText('Exportar la propuesta')).toHaveCount(0);
  await expect(page.getByText('Ver detalles y ajustes')).toHaveCount(0);
  // Hidden presenter control: P switches to consulting, where the tools come back.
  await page.locator('main').click({ position: { x: 5, y: 5 } });
  await page.keyboard.press('p');
  await expect(page.getByRole('button', { name: 'Exportar' }).first()).toBeVisible();
});

test('touch swipe changes section in presentation mode', async ({ page }) => {
  await open(page, { mode: 'presentation', section: 'architecture' });
  await page.waitForTimeout(500);
  await page.evaluate(() => {
    const main = document.getElementById('main')!;
    const ev = (type: string, x: number) => main.dispatchEvent(new PointerEvent(type, { bubbles: true, clientX: x, clientY: 400, pointerType: 'touch' }));
    ev('pointerdown', 900);
    ev('pointerup', 600);
  });
  await expect.poll(() => currentSection(page)).toBe('agents');
});
