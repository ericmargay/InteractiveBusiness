// Commercial proposal as a real PDF (jsPDF + jspdf-autotable). Content comes from the
// shared report model (report.ts) so it matches the on-screen summary and the print view.
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { Derived } from '@/engine/derive';
import type { FormatContext } from '@/lib/format';
import { downloadBlob } from '@/lib/utils';
import type { Session } from '@/state/schema';
import { APP_NAME, fileBase } from './data';
import { buildReport, type Report } from './report';

/** Standard PDF fonts are WinAnsi: keep Latin-1 (accents, ñ, ¿¡, ·, ×) and map the rest to safe ASCII. */
export function pdfSafe(input: string): string {
  return input
    .replace(/[    ]/g, ' ')
    .replace(/[−–—‒]/g, '-')
    .replace(/→/g, '->')
    .replace(/←/g, '<-')
    .replace(/≈/g, '~')
    .replace(/≤/g, '<=')
    .replace(/≥/g, '>=')
    .replace(/÷/g, '/')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/…/g, '...')
    .replace(/•/g, '-')
    .replace(/[^\x00-\xFF]/g, '');
}

const INK: [number, number, number] = [18, 18, 22];
const MUTED: [number, number, number] = [96, 99, 108];
const SUBTLE: [number, number, number] = [150, 153, 160];
const ACCENT: [number, number, number] = [37, 99, 235];
const LINE: [number, number, number] = [226, 227, 231];
const SOFT: [number, number, number] = [246, 247, 249];

type Doc = jsPDF & { lastAutoTable?: { finalY: number } };

export function renderReportPDF(r: Report): jsPDF {
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true }) as Doc;
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const M = 16;
  const CW = W - 2 * M;
  const es = r.lang === 'es';
  let y = M;

  const S = pdfSafe;
  const text = (t: string, x: number, yy: number, o?: Parameters<jsPDF['text']>[3]) => doc.text(S(t), x, yy, o);
  const ensure = (h: number) => {
    if (y + h > H - 18) {
      doc.addPage();
      y = M + 4;
    }
  };
  const para = (t: string, size = 9.5, color: [number, number, number] = MUTED, gap = 1.5) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(size);
    doc.setTextColor(...color);
    const lines = doc.splitTextToSize(S(t), CW) as string[];
    const lh = size * 0.42;
    ensure(lines.length * lh + gap);
    doc.text(lines, M, y + size * 0.32);
    y += lines.length * lh + gap;
  };
  const heading = (n: string, t: string) => {
    ensure(18);
    y += 4;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...ACCENT);
    text(n, M, y);
    doc.setFontSize(14);
    doc.setTextColor(...INK);
    text(t, M, y + 6.5);
    y += 10;
    doc.setDrawColor(...LINE);
    doc.setLineWidth(0.2);
    doc.line(M, y, W - M, y);
    y += 4;
  };
  const table = (head: string[], body: string[][], opts: Partial<Parameters<typeof autoTable>[1]> = {}) => {
    const userParse = opts.didParseCell;
    const colStyles = (opts.columnStyles ?? {}) as Record<number, { halign?: 'left' | 'center' | 'right' }>;
    autoTable(doc, {
      rowPageBreak: 'avoid',
      startY: y,
      margin: { left: M, right: M, bottom: 18 },
      head: [head.map(S)],
      body: body.map((row) => row.map(S)),
      theme: 'plain',
      styles: { font: 'helvetica', fontSize: 8.5, cellPadding: { top: 1.8, bottom: 1.8, left: 2, right: 2 }, textColor: INK, lineColor: LINE, lineWidth: { bottom: 0.15 }, valign: 'top' },
      headStyles: { fontStyle: 'bold', textColor: MUTED, fillColor: SOFT, fontSize: 8 },
      alternateRowStyles: {},
      ...opts,
      didParseCell: (h) => {
        // Header cells follow their column alignment (right-aligned numbers).
        if (h.section === 'head' && colStyles[h.column.index]?.halign) h.cell.styles.halign = colStyles[h.column.index].halign!;
        userParse?.(h);
      },
    });
    y = (doc.lastAutoTable?.finalY ?? y) + 5;
  };

  // ── Cover ─────────────────────────────────────────────────────────────
  doc.setFillColor(10, 10, 12);
  doc.rect(0, 0, W, 92, 'F');
  doc.setFillColor(...ACCENT);
  doc.circle(M + 4, 24, 3.2, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  text('REAL ESTATE INTELLIGENCE', M + 11, 25.5);
  doc.setFontSize(26);
  text(r.title, M, 50);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);
  doc.setTextColor(205, 207, 214);
  text(r.client, M, 60);
  doc.setFontSize(9);
  doc.setTextColor(160, 163, 172);
  text(r.subtitle, M, 70);
  text(`${es ? 'Fecha' : 'Date'}: ${r.date}   ·   ${es ? 'Versión' : 'Version'} ${r.version}   ·   ${es ? 'Moneda' : 'Currency'}: ${r.currency}${r.fxNote ? `   ·   ${r.fxNote}` : ''}`, M, 78);
  doc.setTextColor(251, 179, 21);
  text(r.preliminary.toUpperCase(), M, 86);

  y = 104;
  // Key figures
  const kw = (CW - 3 * 4) / 4;
  r.keyFigures.forEach((k, i) => {
    const x = M + i * (kw + 4);
    doc.setFillColor(...SOFT);
    doc.setDrawColor(...LINE);
    doc.roundedRect(x, y, kw, 26, 2.5, 2.5, 'FD');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...MUTED);
    doc.text(doc.splitTextToSize(S(k.label), kw - 6) as string[], x + 3, y + 5.5);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(...INK);
    text(k.value, x + 3, y + 17);
    if (k.sub) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7);
      doc.setTextColor(...SUBTLE);
      text(k.sub, x + 3, y + 22.5);
    }
  });
  y += 34;
  if (r.demoNote) para(r.demoNote, 8.5, [180, 120, 0]);

  // Closing question (the headline answer)
  ensure(40);
  doc.setFillColor(237, 243, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  const qLines = doc.splitTextToSize(S(r.closing.question), CW - 12) as string[];
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(r.closing.available ? 8.5 : 9);
  const bodyLines = r.closing.available ? (doc.splitTextToSize(S(r.closing.lines.join('  ')), CW - 50) as string[]) : (doc.splitTextToSize(S((es ? 'Faltan datos: ' : 'Missing data: ') + r.closing.missing.join(', ')), CW - 12) as string[]);
  const boxH = 12 + qLines.length * 4.6 + Math.max(18, bodyLines.length * 4) + 4;
  doc.roundedRect(M, y, CW, boxH, 3, 3, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(...INK);
  doc.text(qLines, M + 6, y + 8);
  const by = y + 10 + qLines.length * 4.6;
  if (r.closing.available) {
    doc.setFontSize(34);
    doc.setTextColor(...ACCENT);
    text(String(r.closing.whole), M + 6, by + 13);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...MUTED);
    text(es ? 'operaciones adicionales' : 'additional deals', M + 6, by + 18.5);
    doc.setFontSize(8.5);
    doc.setTextColor(...INK);
    doc.text(bodyLines, M + 44, by + 3);
  } else {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...MUTED);
    doc.text(bodyLines, M + 6, by + 3);
  }
  y += boxH + 4;

  // ── 1. Executive summary ─────────────────────────────────────────────
  heading('01', es ? 'Resumen ejecutivo' : 'Executive summary');
  para(r.completeness, 8.5);
  table([es ? 'Diagnóstico' : 'Assessment', es ? 'Valor' : 'Value', es ? 'Estado' : 'Status'], r.diagnosis.map((x) => [x.label, x.value, x.status]), {
    columnStyles: { 1: { halign: 'right' }, 2: { textColor: MUTED, cellWidth: 26 } },
  });
  if (r.opportunities.length)
    table([es ? 'Oportunidad' : 'Opportunity', es ? 'Problema actual' : 'Current problem', es ? 'Qué cambia' : 'What changes', es ? 'Prioridad' : 'Priority'], r.opportunities.map((o) => [o.title, o.problem, o.opportunity, o.severity]), {
      columnStyles: { 0: { fontStyle: 'bold', cellWidth: 36 }, 3: { cellWidth: 18 } },
    });
  table(
    [es ? 'Solución propuesta' : 'Proposed solution', ''],
    [
      [es ? 'Nivel' : 'Tier', r.solution.tier],
      [es ? 'Agentes' : 'Agents', r.solution.agents.join(', ') || '—'],
      [es ? 'Arquitectura' : 'Architecture', r.solution.architecture],
      [es ? 'Infraestructura provisional' : 'Provisional infrastructure', r.solution.infra.join(' · ') || '—'],
      ...(r.solution.flags.length ? [[es ? 'Consideraciones' : 'Considerations', r.solution.flags.join(' ')]] : []),
    ],
    { columnStyles: { 0: { fontStyle: 'bold', cellWidth: 46 } }, showHead: 'never' },
  );
  para(es ? 'La infraestructura definitiva se elige en la fase 3, con mediciones reales de consumo, latencia y concurrencia.' : 'The final infrastructure is chosen in phase 3, with real measurements of consumption, latency and concurrency.', 8.5);

  // ── 2. Scope ladder ──────────────────────────────────────────────────
  heading('02', es ? 'Escalera de alcance: de la versión austera a la completa' : 'Scope ladder: from austere to complete');
  para(
    es
      ? 'Cada nivel incluye todo lo del anterior. El cliente puede iniciar con la versión austera y crecer por etapas; cada incremento agrega funcionalidad y costo.'
      : 'Each level includes everything in the previous one. The client can start with the austere version and grow in stages; each step adds functionality and cost.',
    8.5,
  );
  table(
    [es ? 'Nivel' : 'Tier', `${es ? 'Implementación' : 'Implementation'} (${r.currency})`, `${es ? 'Mensual' : 'Monthly'} (${r.currency})`, es ? 'Incremento' : 'Increment', es ? 'Agentes' : 'Agents', es ? 'Plazo' : 'Timeline', es ? 'Op. p/ recuperar' : 'Deals to recover'],
    r.ladder.map((l) => [`${l.name}${l.selected ? (es ? '  (seleccionado)' : '  (selected)') : ''}`, l.setup, l.monthly, l.delta, l.agents, l.timeline, l.deals]),
    { columnStyles: { 0: { fontStyle: 'bold' }, 1: { halign: 'right' }, 2: { halign: 'right' }, 4: { halign: 'center' }, 6: { halign: 'right' } } },
  );
  table(
    [es ? 'Nivel' : 'Tier', es ? 'Incluye' : 'Includes', es ? 'No incluye' : 'Does not include'],
    r.ladder.map((l) => [l.name, l.includes.join('\n'), l.excludes.join('\n') || '—']),
    { columnStyles: { 0: { fontStyle: 'bold', cellWidth: 26 }, 2: { textColor: MUTED } }, styles: { fontSize: 7.8, cellPadding: 1.6, lineColor: LINE, lineWidth: { bottom: 0.15 }, textColor: INK } },
  );

  // ── 3. Selected proposal ─────────────────────────────────────────────
  heading('03', es ? 'Propuesta seleccionada y desglose' : 'Selected proposal and breakdown');
  table([es ? 'Categoría' : 'Category', es ? 'Pago único' : 'One-time', es ? 'Mensual' : 'Monthly'], r.breakdown.map((b) => [b.category, b.oneTime, b.monthly]), {
    columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' } },
  });
  table([es ? 'Concepto' : 'Item', es ? 'Facturación' : 'Billing', es ? 'Pago único' : 'One-time', es ? 'Mensual' : 'Monthly'], r.lines.map((l) => [l.label, l.billing, l.oneTime, l.monthly]), {
    styles: { fontSize: 7.6, cellPadding: 1.4, lineColor: LINE, lineWidth: { bottom: 0.1 }, textColor: INK },
    columnStyles: { 1: { textColor: MUTED, cellWidth: 38 }, 2: { halign: 'right', cellWidth: 28 }, 3: { halign: 'right', cellWidth: 28 } },
  });
  table([es ? 'Totales' : 'Totals', ''], r.totals.map((t) => [t.label, t.value]), {
    showHead: 'never',
    columnStyles: { 1: { halign: 'right', fontStyle: 'bold' } },
    didParseCell: (h) => {
      if (h.section === 'body' && r.totals[h.row.index]?.strong) h.cell.styles.fontStyle = 'bold';
    },
  });
  table([es ? 'Calendario de pagos' : 'Payment schedule', es ? 'Cuándo' : 'When', es ? 'Tipo' : 'Type', es ? 'Monto' : 'Amount'], r.schedule.map((x) => [x.label, x.when, x.kind, x.amount]), {
    columnStyles: { 3: { halign: 'right' }, 2: { textColor: MUTED } },
  });

  // ── 4. Financial scenarios ───────────────────────────────────────────
  heading('04', es ? 'Escenarios financieros' : 'Financial scenarios');
  if (r.scenarios.rows.length && r.scenarios.columns.length > 1) {
    table(r.scenarios.columns, r.scenarios.rows, {
      columnStyles: Object.fromEntries(r.scenarios.columns.map((_, i) => [i, i === 0 ? { fontStyle: 'bold' as const, cellWidth: 46 } : { halign: 'right' as const }])),
    });
    para(es ? `Montos en ${r.currency}.` : `Amounts in ${r.currency}.`, 8);
    para(r.scenarios.model, 8);
    para(`${es ? 'Punto de equilibrio operativo' : 'Operating break-even'}: ${r.breakEven}`, 8.5, INK);
    para(`${es ? 'Recuperación de la inversión' : 'Payback'}: ${r.payback}`, 8.5, INK);
  } else para(es ? 'Faltan datos críticos para calcular escenarios.' : 'Critical data missing to compute scenarios.', 9);

  // ── 5. Roadmap ───────────────────────────────────────────────────────
  heading('05', es ? 'Proceso de implementación' : 'Implementation process');
  para(es ? 'No es necesario comprar hardware ni comprometerse con un proveedor de infraestructura antes de validar el producto. El costo y alcance del piloto se definen antes de iniciar.' : 'There is no need to buy hardware or commit to an infrastructure provider before validating the product. Pilot cost and scope are defined before starting.', 8.5);
  table([es ? 'Fase' : 'Phase', es ? 'Duración' : 'Duration', es ? 'Presupuesto' : 'Budget', es ? 'Alcance' : 'Scope', es ? 'Aprobación' : 'Approval'], r.phases.map((p) => [p.name, p.weeks, p.budget, p.scope.join('\n'), p.approval.join('\n')]), {
    styles: { fontSize: 7.6, cellPadding: 1.5, lineColor: LINE, lineWidth: { bottom: 0.15 }, textColor: INK },
    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 34 }, 1: { cellWidth: 16 }, 2: { halign: 'right', cellWidth: 24 } },
  });

  // ── 6. Assumptions, pending, next steps ─────────────────────────────
  heading('06', es ? 'Supuestos, pendientes y siguientes pasos' : 'Assumptions, pending items and next steps');
  table([es ? 'Supuesto' : 'Assumption', es ? 'Valor' : 'Value', es ? 'Origen / estado' : 'Source / status'], r.assumptions.map((a) => [a.label, a.value, a.status]), {
    columnStyles: { 1: { halign: 'right' }, 2: { textColor: MUTED } },
  });
  if (r.pending.length) para(`${es ? 'Información crítica pendiente' : 'Critical information pending'}: ${r.pending.join(', ')}.`, 8.5, [180, 120, 0]);
  table([es ? 'Siguientes pasos' : 'Next steps'], r.nextSteps.map((x, i) => [`${i + 1}. ${x}`]));
  heading('', es ? 'Advertencias' : 'Disclaimers');
  for (const d of r.disclaimers) para(`- ${d}`, 7.8, MUTED, 1);

  // Footer with page numbers on every page.
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...SUBTLE);
    text(`${r.client} · ${es ? 'Propuesta' : 'Proposal'} v${r.version} · ${r.date} · ${es ? 'Preliminar' : 'Preliminary'}`, M, H - 8);
    text(`${es ? 'Página' : 'Page'} ${i} ${es ? 'de' : 'of'} ${pages}`, W - M, H - 8, { align: 'right' });
  }
  doc.setProperties({ title: S(`${r.title} — ${r.client}`), subject: S(r.subtitle), creator: S(APP_NAME), keywords: 'preliminar, estimaciones' });
  return doc;
}

export async function exportPDF(s: Session, d: Derived, ctx: FormatContext): Promise<void> {
  const report = buildReport(s, d, ctx);
  const doc = renderReportPDF(report);
  downloadBlob(doc.output('arraybuffer'), `${fileBase(s)}.pdf`, 'application/pdf');
}
