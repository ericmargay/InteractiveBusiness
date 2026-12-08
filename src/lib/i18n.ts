import { useMemo } from 'react';
import type { LText } from '@/config/types';
import { useApp } from '@/state/store';
import {
  formatDate,
  formatMoney,
  formatMonths,
  formatNumber,
  formatPercent,
  formatTokens,
  fromDisplayCurrency,
  toDisplayCurrency,
  type FormatContext,
  type MoneyOpts,
} from './format';

/**
 * Bilingual helpers. Strings live next to the component as (es, en) pairs:
 *   const { t, l, money, pct } = useI18n();
 *   t('Inversión inicial', 'Initial investment');  l(def.name);  money(240000)
 */
export function useI18n() {
  const lang = useApp((s) => s.ui.lang);
  const currency = useApp((s) => s.session.meta.currency);
  const fxRate = useApp((s) => s.session.meta.fx.rate);
  return useMemo(() => {
    const ctx: FormatContext = { lang, currency, fxRate };
    return {
      lang,
      currency,
      fxRate,
      ctx,
      t: (es: string, en: string) => (lang === 'es' ? es : en),
      l: (x: LText | null | undefined) => (x ? x[lang] : ''),
      money: (v: number | null | undefined, opts?: MoneyOpts) => formatMoney(v, ctx, opts),
      num: (v: number | null | undefined, decimals = 0, opts?: { sign?: boolean; compact?: boolean }) => formatNumber(v, lang, decimals, opts),
      pct: (v: number | null | undefined, decimals = 1, opts?: { sign?: boolean }) => formatPercent(v, lang, decimals, opts),
      months: (v: number | null | undefined, decimals = 1) => formatMonths(v, lang, decimals),
      date: (iso: string | null | undefined, o?: Intl.DateTimeFormatOptions) => formatDate(iso, lang, o),
      tokens: (v: number | null | undefined) => formatTokens(v, lang),
      /** MXN → display currency number (for chart axes / inputs). */
      toDisplay: (mxn: number) => toDisplayCurrency(mxn, ctx),
      fromDisplay: (v: number) => fromDisplayCurrency(v, ctx),
    };
  }, [lang, currency, fxRate]);
}

export type I18n = ReturnType<typeof useI18n>;
