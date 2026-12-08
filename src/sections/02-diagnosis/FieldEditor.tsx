// One assessment field: label, data-status picker, the editor for its kind and an optional note.
// Unknown stays unknown: empty inputs store null (status "pending"), never 0.
import * as React from 'react';
import { Info, MessageSquarePlus, Star } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Tip } from '@/components/ui/tooltip';
import { NumberField } from '@/components/common/NumberField';
import { StatusPicker } from '@/components/common/Status';
import { CHANNELS, type FieldDef, type FieldOption } from '@/config/assessment';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { useDerived } from '@/state/hooks';
import type { Tracked } from '@/state/schema';
import { useApp } from '@/state/store';

const EMPTY: Tracked = { value: null, status: 'pending' };

function Chip({ selected, onClick, children, large, id }: { selected: boolean; onClick: () => void; children: React.ReactNode; large?: boolean; id?: string }) {
  return (
    <button
      id={id}
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        'rounded-full border font-medium transition-colors',
        large ? 'px-4 py-2 text-[14px]' : 'px-3 py-1.5 text-[12.5px]',
        selected ? 'border-accent/50 bg-accent-soft text-accent' : 'border-border bg-surface-2 text-fg-muted hover:border-border-strong hover:text-fg',
      )}
    >
      {children}
    </button>
  );
}

function ChipGroup({ options, selected, onToggle, large, inputId }: { options: FieldOption[]; selected: string[]; onToggle: (v: string) => void; large?: boolean; inputId: string }) {
  const { l } = useI18n();
  return (
    <div className="flex flex-wrap gap-1.5" role="group">
      {options.map((o, i) => (
        <Chip key={o.value} id={i === 0 ? inputId : undefined} selected={selected.includes(o.value)} onClick={() => onToggle(o.value)} large={large}>
          {l(o.label)}
        </Chip>
      ))}
    </div>
  );
}

function ChannelMixEditor({ fieldId, value, large }: { fieldId: string; value: Record<string, number> | null; large?: boolean }) {
  const { t, l, pct, num } = useI18n();
  const setField = useApp((s) => s.setField);
  const d = useDerived();
  const mix = value ?? {};
  const total = Object.values(mix).reduce((a, b) => a + b, 0);
  const has = Object.keys(mix).length > 0;
  const ok = Math.abs(total - 1) < 0.005;
  const update = (ch: string, v: number | null) => {
    const next = { ...mix };
    if (v === null) delete next[ch];
    else next[ch] = v;
    setField(fieldId, Object.keys(next).length ? next : null);
  };
  return (
    <div className="flex flex-col gap-2">
      <div className={cn('grid gap-x-4 gap-y-2', large ? 'sm:grid-cols-2' : 'sm:grid-cols-2')}>
        {CHANNELS.map((c, i) => {
          const share = mix[c.value] ?? null;
          return (
            <div key={c.value} className="flex items-center gap-2">
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between text-[12px]">
                  <span className="truncate text-fg-muted">{l(c.label)}</span>
                  {share !== null && d.leads !== null && <span className="tabular text-fg-subtle">≈ {num(d.leads * share)}</span>}
                </div>
                <div className="mt-1 h-1 overflow-hidden rounded-full bg-surface-3">
                  <div className="h-full rounded-full bg-accent transition-[width] duration-300" style={{ width: `${Math.min(100, (share ?? 0) * 100)}%` }} />
                </div>
              </div>
              <NumberField
                id={i === 0 ? `in-${fieldId}` : undefined}
                className="w-24 shrink-0"
                size="sm"
                kind="percent"
                decimals={1}
                min={0}
                max={1}
                allowNull
                value={share}
                onChange={(v) => update(c.value, v)}
                aria-label={l(c.label)}
              />
            </div>
          );
        })}
      </div>
      {has && (
        <div className={cn('flex flex-wrap items-center justify-between gap-2 rounded-lg px-3 py-2 text-[12px]', ok ? 'bg-positive-soft text-positive' : 'bg-warning-soft text-fg')}>
          <span className="tabular">
            {t('Suma', 'Total')}: {pct(total, 1)} {!ok && `· ${t('debe sumar 100%', 'must add up to 100%')}`}
          </span>
          {!ok && total > 0 && (
            <button
              type="button"
              className="font-medium text-accent hover:underline"
              onClick={() => setField(fieldId, Object.fromEntries(Object.entries(mix).map(([k, v]) => [k, v / total])))}
            >
              {t('Normalizar a 100%', 'Normalize to 100%')}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export function FieldEditor({ field, large, flash }: { field: FieldDef; large?: boolean; flash?: boolean }) {
  const { t, l, lang } = useI18n();
  const tracked = useApp((s) => s.session.assessment[field.id]) ?? EMPTY;
  const setField = useApp((s) => s.setField);
  const setStatus = useApp((s) => s.setFieldStatus);
  const mutate = useApp((s) => s.mutate);
  const [noteOpen, setNoteOpen] = React.useState(!!tracked.note);
  const inputId = `in-${field.id}`;
  const v = tracked.value;
  const size = large ? 'md' : 'sm';

  const numeric = (kind: 'integer' | 'number' | 'percent' | 'currency', suffix?: string, decimals?: number) => (
    <NumberField
      id={inputId}
      size={size}
      className={large ? 'h-11 max-w-xs text-base' : 'max-w-[220px]'}
      kind={kind}
      allowNull
      min={field.min ?? 0}
      max={kind === 'percent' ? 1 : field.max}
      decimals={decimals}
      suffix={suffix}
      value={typeof v === 'number' ? v : null}
      onChange={(n) => setField(field.id, n)}
      aria-label={l(field.label)}
    />
  );

  let control: React.ReactNode;
  switch (field.kind) {
    case 'text':
      control = (
        <Input
          id={inputId}
          className={large ? 'h-11 text-base' : undefined}
          value={typeof v === 'string' ? v : ''}
          placeholder={t('Pendiente', 'Pending')}
          onChange={(e) => setField(field.id, e.target.value)}
          onKeyDown={(e) => e.stopPropagation()}
        />
      );
      break;
    case 'integer':
      control = numeric('integer');
      break;
    case 'number':
      control = numeric('number', undefined, 2);
      break;
    case 'percent':
      control = numeric('percent', undefined, 2);
      break;
    case 'currency':
      control = numeric('currency');
      break;
    case 'minutes':
      control = numeric('number', 'min', 0);
      break;
    case 'hours':
      control = numeric('number', t('h/mes', 'h/mo'), 0);
      break;
    case 'days':
      control = numeric('number', t('días', 'days'), 0);
      break;
    case 'select': {
      const cur = typeof v === 'string' ? v : null;
      control = <ChipGroup inputId={inputId} large={large} options={field.options ?? []} selected={cur ? [cur] : []} onToggle={(x) => setField(field.id, cur === x ? null : x)} />;
      break;
    }
    case 'multi': {
      const cur = Array.isArray(v) ? v : [];
      control = (
        <ChipGroup
          inputId={inputId}
          large={large}
          options={field.options ?? []}
          selected={cur}
          onToggle={(x) => setField(field.id, cur.includes(x) ? cur.filter((y) => y !== x) : [...cur, x])}
        />
      );
      break;
    }
    case 'tri': {
      const cur = typeof v === 'string' ? v : null;
      const options: FieldOption[] = [
        { value: 'yes', label: { es: 'Sí', en: 'Yes' } },
        { value: 'no', label: { es: 'No', en: 'No' } },
        { value: 'unknown', label: { es: 'No se sabe', en: 'Unknown' } },
      ];
      control = <ChipGroup inputId={inputId} large={large} options={options} selected={cur ? [cur] : []} onToggle={(x) => setField(field.id, cur === x ? null : x)} />;
      break;
    }
    case 'channelMix':
      control = <ChannelMixEditor fieldId={field.id} large={large} value={v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, number>) : null} />;
      break;
  }

  return (
    <div
      id={`field-${field.id}`}
      className={cn(
        'scroll-mt-28 rounded-2xl border bg-surface transition-[border-color,box-shadow] duration-500',
        large ? 'p-5' : 'p-4',
        field.kind === 'channelMix' && 'sm:col-span-2',
        flash ? 'border-accent shadow-[0_0_0_4px_var(--accent-soft)]' : 'border-border',
      )}
    >
      <div className="mb-3 flex items-start justify-between gap-3">
        <label htmlFor={field.kind === 'select' || field.kind === 'multi' || field.kind === 'tri' ? undefined : inputId} className={cn('flex min-w-0 items-center gap-1.5 font-medium leading-snug', large ? 'text-[15px]' : 'text-[13px]')}>
          <span>{l(field.label)}</span>
          {field.critical && (
            <Tip content={t('Variable crítica: alimenta los resultados financieros.', 'Critical variable: feeds the financial results.')}>
              <Star className="size-3.5 shrink-0 fill-accent text-accent" aria-label={t('Crítica', 'Critical')} />
            </Tip>
          )}
          {field.help && (
            <Tip content={l(field.help)}>
              <Info className="size-3.5 shrink-0 cursor-help text-fg-subtle" />
            </Tip>
          )}
        </label>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => setNoteOpen((o) => !o)}
            className={cn('rounded-md p-1 hover:bg-surface-2', tracked.note ? 'text-accent' : 'text-fg-subtle hover:text-fg')}
            aria-label={t('Nota', 'Note')}
            title={t('Nota', 'Note')}
          >
            <MessageSquarePlus className="size-3.5" />
          </button>
          <StatusPicker status={tracked.status} onChange={(s) => setStatus(field.id, s)} />
        </div>
      </div>
      {control}
      {field.help && large && <p className="mt-2 text-[12px] text-fg-subtle">{l(field.help)}</p>}
      {noteOpen && (
        <Input
          className="mt-2.5 h-8 text-[12.5px]"
          placeholder={lang === 'es' ? 'Nota (fuente, contexto, quién lo dijo…)' : 'Note (source, context, who said it…)'}
          value={tracked.note ?? ''}
          onKeyDown={(e) => e.stopPropagation()}
          onChange={(e) =>
            mutate((s) => {
              const cur = s.assessment[field.id] ?? { value: null, status: 'pending' as const };
              s.assessment[field.id] = { ...cur, note: e.target.value || undefined };
            })
          }
        />
      )}
    </div>
  );
}
