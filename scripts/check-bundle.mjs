// Fails the client build if anything from the confidential internal tool leaked into dist/.
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const MARKERS = ['INTERNAL-PROVIDER-TOOL', 'Rentabilidad del proveedor', 'Provider profitability', 'costo directo mensual', 'directMonthlyCost'];
const root = path.resolve('dist');
async function* walk(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else if (/\.(js|html|css|json|map)$/.test(e.name)) yield p;
  }
}
const hits = [];
for await (const f of walk(root)) {
  const txt = await readFile(f, 'utf8');
  for (const m of MARKERS) if (txt.includes(m)) hits.push(`${path.relative(root, f)} → "${m}"`);
}
if (hits.length) {
  console.error('✖ Confidential internal-tool content found in the client bundle:\n  ' + hits.join('\n  '));
  process.exit(1);
}
console.log('✓ check-bundle: client build contains no internal-tool content.');
