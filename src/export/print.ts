// Printable version: the same report model rendered as static HTML into #print-root,
// printed with the browser dialog (also "Save as PDF" on iPad / macOS) and cleaned up after.
import type { Derived } from '@/engine/derive';
import type { FormatContext } from '@/lib/format';
import type { Session } from '@/state/schema';
import { buildReport, type Report } from './report';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const STYLE = `
#print-root{font-family:'Geist Variable',Inter,-apple-system,Helvetica,Arial,sans-serif;color:#111216;font-size:10pt;line-height:1.45;background:#fff}
#print-root *{box-sizing:border-box}
#print-root .cover{background:#0a0a0c;color:#fff;padding:22mm 14mm 14mm;border-radius:4mm;margin-bottom:8mm;-webkit-print-color-adjust:exact;print-color-adjust:exact}
#print-root .brand{font-size:8pt;font-weight:700;letter-spacing:.14em;color:#c9ccd4}
#print-root .brand i{display:inline-block;width:8px;height:8px;border-radius:50%;background:#2563eb;margin-right:6px;vertical-align:middle}
#print-root h1{font-size:28pt;letter-spacing:-.02em;margin:10mm 0 2mm;font-weight:650}
#print-root .client{font-size:13pt;color:#d6d8de}
#print-root .meta{font-size:8.5pt;color:#9a9da6;margin-top:4mm}
#print-root .prelim{font-size:8pt;color:#fbb315;margin-top:3mm;font-weight:600;text-transform:uppercase;letter-spacing:.04em}
#print-root .kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:3mm;margin:0 0 6mm}
#print-root .kpi{border:1px solid #e3e4e8;border-radius:3mm;padding:3mm;background:#f6f7f9;-webkit-print-color-adjust:exact;print-color-adjust:exact}
#print-root .kpi .l{font-size:7.5pt;color:#60636c}
#print-root .kpi .v{font-size:12.5pt;font-weight:700;margin-top:1mm;font-variant-numeric:tabular-nums}
#print-root .kpi .s{font-size:7pt;color:#9699a0}
#print-root .closing{background:#edf3ff;border-radius:3mm;padding:5mm;margin-bottom:6mm;display:grid;grid-template-columns:32mm 1fr;gap:4mm;-webkit-print-color-adjust:exact;print-color-adjust:exact}
#print-root .closing .q{grid-column:1/-1;font-weight:700;font-size:11pt}
#print-root .closing .big{font-size:38pt;font-weight:700;color:#2563eb;line-height:1}
#print-root .closing .big small{display:block;font-size:8pt;color:#60636c;font-weight:400;margin-top:1mm}
#print-root .closing ul{margin:0;padding-left:4mm;font-size:9pt}
#print-root h2{font-size:14pt;margin:7mm 0 1mm;font-weight:650;letter-spacing:-.01em;break-after:avoid}
#print-root h2 span{display:block;font-size:7.5pt;color:#2563eb;letter-spacing:.12em;font-weight:700}
#print-root p{margin:1mm 0 2mm;color:#4a4d55}
#print-root table{width:100%;border-collapse:collapse;margin:2mm 0 4mm;font-size:8.6pt;break-inside:auto}
#print-root th{text-align:left;font-weight:600;color:#60636c;background:#f6f7f9;padding:1.6mm 2mm;-webkit-print-color-adjust:exact;print-color-adjust:exact}
#print-root td{padding:1.6mm 2mm;border-bottom:.2mm solid #e3e4e8;vertical-align:top}
#print-root tr{break-inside:avoid}
#print-root td.n,#print-root th.n{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
#print-root td.m{color:#60636c}
#print-root tr.sel td{background:#edf3ff;-webkit-print-color-adjust:exact;print-color-adjust:exact}
#print-root tr.strong td{font-weight:700}
#print-root .warn{color:#9a6700}
#print-root ul.plain{margin:1mm 0 3mm;padding-left:5mm}
#print-root .disc{font-size:7.8pt;color:#60636c}
#print-root .foot{margin-top:6mm;font-size:7.5pt;color:#9699a0;border-top:.2mm solid #e3e4e8;padding-top:2mm}
#print-root .page-break{break-before:page}
`;

function tableHTML(head: string[], rows: string[][], opts: { num?: number[]; muted?: number[]; rowClass?: (i: number) => string } = {}) {
  const cls = (i: number) => [opts.num?.includes(i) ? 'n' : '', opts.muted?.includes(i) ? 'm' : ''].join(' ').trim();
  return `<table><thead><tr>${head.map((h, i) => `<th class="${cls(i)}">${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows
    .map((r, ri) => `<tr class="${opts.rowClass?.(ri) ?? ''}">${r.map((c, i) => `<td class="${cls(i)}">${esc(c).replace(/\n/g, '<br>')}</td>`).join('')}</tr>`)
    .join('')}</tbody></table>`;
}

export function reportHTML(r: Report): string {
  const es = r.lang === 'es';
  const h = (n: string, t: string) => `<h2>${n ? `<span>${n}</span>` : ''}${esc(t)}</h2>`;
  const parts: string[] = [];
  parts.push(`<style>${STYLE}</style>`);
  parts.push(`<section class="cover"><div class="brand"><i></i>REAL ESTATE INTELLIGENCE</div><h1>${esc(r.title)}</h1><div class="client">${esc(r.client)}</div><div class="meta">${esc(r.subtitle)}<br>${esc(
    `${es ? 'Fecha' : 'Date'}: ${r.date} · ${es ? 'Versión' : 'Version'} ${r.version} · ${es ? 'Moneda' : 'Currency'}: ${r.currency}${r.fxNote ? ` · ${r.fxNote}` : ''} · ${r.validity}`,
  )}</div><div class="prelim">${esc(r.preliminary)}</div></section>`);
  parts.push(`<div class="kpis">${r.keyFigures.map((k) => `<div class="kpi"><div class="l">${esc(k.label)}</div><div class="v">${esc(k.value)}</div>${k.sub ? `<div class="s">${esc(k.sub)}</div>` : ''}</div>`).join('')}</div>`);
  if (r.demoNote) parts.push(`<p class="warn">${esc(r.demoNote)}</p>`);
  parts.push(
    `<div class="closing"><div class="q">${esc(r.closing.question)}</div>${
      r.closing.available
        ? `<div class="big">${r.closing.whole}<small>${es ? 'operaciones adicionales' : 'additional deals'}</small></div><ul>${r.closing.lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>`
        : `<p style="grid-column:1/-1">${esc((es ? 'Faltan datos: ' : 'Missing data: ') + r.closing.missing.join(', '))}</p>`
    }</div>`,
  );

  parts.push(h('01', es ? 'Resumen ejecutivo' : 'Executive summary'));
  parts.push(`<p>${esc(r.completeness)}</p>`);
  parts.push(tableHTML([es ? 'Diagnóstico' : 'Assessment', es ? 'Valor' : 'Value', es ? 'Estado' : 'Status'], r.diagnosis.map((x) => [x.label, x.value, x.status]), { num: [1], muted: [2] }));
  if (r.opportunities.length)
    parts.push(tableHTML([es ? 'Oportunidad' : 'Opportunity', es ? 'Problema actual' : 'Current problem', es ? 'Qué cambia' : 'What changes', es ? 'Prioridad' : 'Priority'], r.opportunities.map((o) => [o.title, o.problem, o.opportunity, o.severity]), { muted: [3] }));
  parts.push(
    tableHTML(
      [es ? 'Solución propuesta' : 'Proposed solution', ''],
      [
        [es ? 'Nivel' : 'Tier', r.solution.tier],
        [es ? 'Agentes' : 'Agents', r.solution.agents.join(', ') || '—'],
        [es ? 'Arquitectura' : 'Architecture', r.solution.architecture],
        [es ? 'Infraestructura provisional' : 'Provisional infrastructure', r.solution.infra.join(' · ') || '—'],
        ...(r.solution.flags.length ? [[es ? 'Consideraciones' : 'Considerations', r.solution.flags.join(' ')]] : []),
      ],
    ),
  );

  parts.push(h('02', es ? 'Escalera de alcance: de la versión austera a la completa' : 'Scope ladder: from austere to complete'));
  parts.push(`<p>${esc(es ? 'Cada nivel incluye todo lo del anterior. Se puede iniciar con la versión austera y crecer por etapas; cada incremento agrega funcionalidad y costo.' : 'Each level includes everything in the previous one. You can start with the austere version and grow in stages; each step adds functionality and cost.')}</p>`);
  parts.push(
    tableHTML(
      [es ? 'Nivel' : 'Tier', `${es ? 'Implementación' : 'Implementation'} (${r.currency})`, `${es ? 'Mensual' : 'Monthly'} (${r.currency})`, es ? 'Incremento' : 'Increment', es ? 'Agentes' : 'Agents', es ? 'Plazo' : 'Timeline', es ? 'Op. para recuperar' : 'Deals to recover'],
      r.ladder.map((l) => [l.name, l.setup, l.monthly, l.delta, l.agents, l.timeline, l.deals]),
      { num: [1, 2, 4, 6], rowClass: (i) => (r.ladder[i].selected ? 'sel' : '') },
    ),
  );
  parts.push(tableHTML([es ? 'Nivel' : 'Tier', es ? 'Incluye' : 'Includes', es ? 'No incluye' : 'Does not include'], r.ladder.map((l) => [l.name, l.includes.join('\n'), l.excludes.join('\n') || '—']), { muted: [2], rowClass: (i) => (r.ladder[i].selected ? 'sel' : '') }));

  parts.push(`<div class="page-break"></div>`);
  parts.push(h('03', es ? 'Propuesta seleccionada y desglose' : 'Selected proposal and breakdown'));
  parts.push(tableHTML([es ? 'Categoría' : 'Category', es ? 'Pago único' : 'One-time', es ? 'Mensual' : 'Monthly'], r.breakdown.map((b) => [b.category, b.oneTime, b.monthly]), { num: [1, 2] }));
  parts.push(tableHTML([es ? 'Concepto' : 'Item', es ? 'Facturación' : 'Billing', es ? 'Pago único' : 'One-time', es ? 'Mensual' : 'Monthly'], r.lines.map((l) => [l.label, l.billing, l.oneTime, l.monthly]), { num: [2, 3], muted: [1] }));
  parts.push(tableHTML([es ? 'Totales' : 'Totals', ''], r.totals.map((t) => [t.label, t.value]), { num: [1], rowClass: (i) => (r.totals[i].strong ? 'strong' : '') }));
  parts.push(tableHTML([es ? 'Calendario de pagos' : 'Payment schedule', es ? 'Cuándo' : 'When', es ? 'Tipo' : 'Type', es ? 'Monto' : 'Amount'], r.schedule.map((x) => [x.label, x.when, x.kind, x.amount]), { num: [3], muted: [2] }));

  parts.push(h('04', es ? 'Escenarios financieros' : 'Financial scenarios'));
  if (r.scenarios.columns.length > 1) {
    parts.push(tableHTML(r.scenarios.columns, r.scenarios.rows, { num: r.scenarios.columns.map((_, i) => i).slice(1) }));
    parts.push(`<p>${esc(r.scenarios.model)} ${esc(es ? `Montos en ${r.currency}.` : `Amounts in ${r.currency}.`)}</p>`);
    parts.push(`<p><strong>${esc(es ? 'Punto de equilibrio operativo' : 'Operating break-even')}:</strong> ${esc(r.breakEven)}<br><strong>${esc(es ? 'Recuperación' : 'Payback')}:</strong> ${esc(r.payback)}</p>`);
  } else parts.push(`<p class="warn">${esc(es ? 'Faltan datos críticos para calcular escenarios.' : 'Critical data missing to compute scenarios.')}</p>`);

  parts.push(h('05', es ? 'Proceso de implementación' : 'Implementation process'));
  parts.push(`<p>${esc(es ? 'No es necesario comprar hardware ni comprometerse con un proveedor de infraestructura antes de validar el producto. El costo y alcance del piloto se definen antes de iniciar.' : 'No hardware purchase or infrastructure commitment is needed before validating the product. Pilot cost and scope are defined before starting.')}</p>`);
  parts.push(tableHTML([es ? 'Fase' : 'Phase', es ? 'Duración' : 'Duration', es ? 'Presupuesto' : 'Budget', es ? 'Alcance' : 'Scope', es ? 'Aprobación' : 'Approval'], r.phases.map((p) => [p.name, p.weeks, p.budget, p.scope.join('\n'), p.approval.join('\n')]), { num: [2] }));

  parts.push(h('06', es ? 'Supuestos, pendientes y siguientes pasos' : 'Assumptions, pending items and next steps'));
  parts.push(tableHTML([es ? 'Supuesto' : 'Assumption', es ? 'Valor' : 'Value', es ? 'Origen / estado' : 'Source / status'], r.assumptions.map((a) => [a.label, a.value, a.status]), { num: [1], muted: [2] }));
  if (r.pending.length) parts.push(`<p class="warn">${esc(`${es ? 'Información crítica pendiente' : 'Critical information pending'}: ${r.pending.join(', ')}.`)}</p>`);
  parts.push(`<ol class="plain">${r.nextSteps.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>`);
  parts.push(h('', es ? 'Advertencias' : 'Disclaimers'));
  parts.push(`<ul class="plain disc">${r.disclaimers.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`);
  parts.push(`<div class="foot">${esc(`${r.client} · ${es ? 'Propuesta' : 'Proposal'} v${r.version} · ${r.date} · ${r.preliminary}`)}</div>`);
  return parts.join('\n');
}

/** Renders the printable proposal into #print-root and opens the browser print dialog. */
export async function printProposal(s: Session, d: Derived, ctx: FormatContext): Promise<void> {
  let root = document.getElementById('print-root');
  if (!root) {
    root = document.createElement('div');
    root.id = 'print-root';
    document.body.appendChild(root);
  }
  root.innerHTML = reportHTML(buildReport(s, d, ctx));
  document.body.classList.add('printing');
  // The app may be in dark theme: print on white paper regardless.
  const html = document.documentElement;
  const prev = { bg: html.style.background, scheme: html.style.colorScheme };
  html.style.background = '#fff';
  html.style.colorScheme = 'light';
  const cleanup = () => {
    document.body.classList.remove('printing');
    html.style.background = prev.bg;
    html.style.colorScheme = prev.scheme;
    if (root) root.innerHTML = '';
    window.removeEventListener('afterprint', cleanup);
  };
  window.addEventListener('afterprint', cleanup);
  // Let the browser lay out the injected content before opening the dialog.
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  window.print();
}
