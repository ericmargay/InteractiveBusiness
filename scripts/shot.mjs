// Screenshot helper for visual checks: node scripts/shot.mjs --url http://localhost:5173 --section roi --mode consulting --demo --out capturas/roi.png
// Uses the locally installed Google Chrome through Playwright (no browser download needed).
import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, arr) => {
    if (a.startsWith('--')) acc.push([a.slice(2), arr[i + 1] && !arr[i + 1].startsWith('--') ? arr[i + 1] : true]);
    return acc;
  }, []),
);
const url = args.url ?? 'http://localhost:5173/';
const section = args.section ?? 'intro';
const out = args.out ?? `capturas/${section}.png`;
const width = Number(args.width ?? 1440);
const height = Number(args.height ?? 900);
await mkdir(path.dirname(out), { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: Number(args.scale ?? 1) });
const errors = [];
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(url, { waitUntil: 'networkidle' });
await page.evaluate(
  ({ section, mode, demo, theme, lang, details }) => {
    const st = window.__rei.getState();
    if (demo) st.loadDemo('replace');
    st.setUi({ sectionId: section, mode: mode ?? 'consulting', theme: theme ?? 'dark', lang: lang ?? 'es', showDetails: !!details, sidebarOpen: true });
  },
  { section, mode: args.mode, demo: !!args.demo, theme: args.theme, lang: args.lang, details: !!args.details },
);
await page.waitForTimeout(Number(args.wait ?? 1800));
if (args.scroll) {
  await page.evaluate((y) => document.getElementById('main')?.scrollTo({ top: Number(y) }), args.scroll);
  await page.waitForTimeout(600);
}
await page.screenshot({ path: out });
console.log(out);
await browser.close();
if (errors.length) {
  console.log('Console errors:\n - ' + errors.join('\n - '));
  process.exitCode = 1;
}
