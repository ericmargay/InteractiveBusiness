// Pure number/currency formatting. All money in the app is stored in MXN;
// conversion to USD happens only at display/export time with the session's editable FX rate.
export type Lang = 'es' | 'en';
export type Currency = 'MXN' | 'USD';

export interface FormatContext {
  lang: Lang;
  currency: Currency;
  /** MXN per 1 USD */
  fxRate: number;
}

export const DASH = '—';
const locale = (lang: Lang) => (lang === 'es' ? 'es-MX' : 'en-US');

export function toDisplayCurrency(mxn: number, ctx: FormatContext) {
  return ctx.currency === 'USD' ? mxn / (ctx.fxRate || 1) : mxn;
}
export function fromDisplayCurrency(value: number, ctx: FormatContext) {
  return ctx.currency === 'USD' ? value * (ctx.fxRate || 1) : value;
}

export interface MoneyOpts {
  compact?: boolean;
  decimals?: number;
  sign?: boolean;
  /** Skip conversion: value is already in the display currency. */
  raw?: boolean;
  /** Force a currency regardless of context (e.g. USD-priced GPU hours). */
  currency?: Currency;
  code?: boolean;
}

export function formatMoney(mxn: number | null | undefined, ctx: FormatContext, opts: MoneyOpts = {}) {
  if (mxn === null || mxn === undefined || !Number.isFinite(mxn)) return DASH;
  const cur = opts.currency ?? ctx.currency;
  const v = opts.raw || opts.currency ? mxn : toDisplayCurrency(mxn, ctx);
  const abs = Math.abs(v);
  const decimals = opts.decimals ?? (abs !== 0 && abs < 10 ? 2 : 0);
  const nf = new Intl.NumberFormat(locale(ctx.lang), {
    useGrouping: 'always',
    notation: opts.compact && abs >= 10_000 ? 'compact' : 'standard',
    maximumFractionDigits: opts.compact && abs >= 10_000 ? 1 : decimals,
    minimumFractionDigits: opts.compact && abs >= 10_000 ? 0 : decimals,
  });
  const s = nf.format(abs);
  const signStr = v < 0 ? '−' : opts.sign && v > 0 ? '+' : '';
  const code = opts.code === false ? '' : ` ${cur}`;
  return `${signStr}$${s}${code}`;
}

export function formatNumber(v: number | null | undefined, lang: Lang, decimals = 0, opts: { sign?: boolean; compact?: boolean } = {}) {
  if (v === null || v === undefined || !Number.isFinite(v)) return DASH;
  const nf = new Intl.NumberFormat(locale(lang), {
    useGrouping: 'always',
    maximumFractionDigits: decimals,
    minimumFractionDigits: decimals,
    notation: opts.compact && Math.abs(v) >= 10_000 ? 'compact' : 'standard',
  });
  const s = nf.format(Math.abs(v));
  return `${v < 0 ? '−' : opts.sign && v > 0 ? '+' : ''}${s}`;
}

/** Fractions in, percent out: 0.125 -> "12.5%". */
export function formatPercent(fraction: number | null | undefined, lang: Lang, decimals = 1, opts: { sign?: boolean } = {}) {
  if (fraction === null || fraction === undefined || !Number.isFinite(fraction)) return DASH;
  return `${formatNumber(fraction * 100, lang, decimals, opts)}%`;
}

export function formatMonths(m: number | null | undefined, lang: Lang, decimals = 1) {
  if (m === null || m === undefined || !Number.isFinite(m)) return DASH;
  const n = formatNumber(m, lang, Number.isInteger(m) ? 0 : decimals);
  if (lang === 'es') return `${n} ${m === 1 ? 'mes' : 'meses'}`;
  return `${n} ${m === 1 ? 'month' : 'months'}`;
}

export function formatDate(iso: string | null | undefined, lang: Lang, opts: Intl.DateTimeFormatOptions = { dateStyle: 'medium' }) {
  if (!iso) return DASH;
  // Date-only strings (YYYY-MM-DD) are calendar dates: read them as local, not UTC midnight.
  const d = /^\d{4}-\d{2}-\d{2}$/.test(iso) ? new Date(`${iso}T12:00:00`) : new Date(iso);
  if (Number.isNaN(d.getTime())) return DASH;
  return new Intl.DateTimeFormat(locale(lang), opts).format(d);
}

export function formatTokens(v: number | null | undefined, lang: Lang) {
  if (v === null || v === undefined || !Number.isFinite(v)) return DASH;
  if (Math.abs(v) >= 1e9) return `${formatNumber(v / 1e9, lang, 2)} B`;
  if (Math.abs(v) >= 1e6) return `${formatNumber(v / 1e6, lang, 1)} M`;
  if (Math.abs(v) >= 1e3) return `${formatNumber(v / 1e3, lang, 1)} k`;
  return formatNumber(v, lang, 0);
}
