import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import type { DataStatus } from '@/state/schema';
import type { VerificationStatus } from '@/config/pricing';

export const STATUS_META: Record<DataStatus, { es: string; en: string; color: string; short: { es: string; en: string } }> = {
  confirmed: { es: 'Información confirmada', en: 'Confirmed information', color: 'var(--st-confirmed)', short: { es: 'Confirmado', en: 'Confirmed' } },
  estimate: { es: 'Estimación del cliente', en: 'Client estimate', color: 'var(--st-estimate)', short: { es: 'Estimación', en: 'Estimate' } },
  demo: { es: 'Supuesto de demostración', en: 'Demo assumption', color: 'var(--st-demo)', short: { es: 'Demo', en: 'Demo' } },
  pending: { es: 'Información pendiente', en: 'Pending information', color: 'var(--st-pending)', short: { es: 'Pendiente', en: 'Pending' } },
};
export const STATUS_ORDER: DataStatus[] = ['confirmed', 'estimate', 'demo', 'pending'];

export function StatusDot({ status, className }: { status: DataStatus; className?: string }) {
  return <span className={cn('inline-block size-2 shrink-0 rounded-full', className)} style={{ background: STATUS_META[status].color }} />;
}

export function StatusBadge({ status, className }: { status: DataStatus; className?: string }) {
  const { lang } = useI18n();
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-2 py-0.5 text-[11px] font-medium text-fg-muted hairline', className)}>
      <StatusDot status={status} />
      {STATUS_META[status].short[lang]}
    </span>
  );
}

/** Click the badge to change a field's data status. */
export function StatusPicker({ status, onChange, disabled }: { status: DataStatus; onChange: (s: DataStatus) => void; disabled?: boolean }) {
  const { lang, t } = useI18n();
  return (
    <Popover>
      <PopoverTrigger asChild disabled={disabled}>
        <button type="button" className="rounded-full outline-none focus-visible:ring-2 focus-visible:ring-accent" aria-label={t('Estado del dato', 'Data status')}>
          <StatusBadge status={status} />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-60 p-1" align="end">
        {STATUS_ORDER.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => onChange(s)}
            className={cn('flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-sm hover:bg-surface-2', s === status && 'bg-surface-2')}
          >
            <StatusDot status={s} />
            {STATUS_META[s][lang]}
          </button>
        ))}
      </PopoverContent>
    </Popover>
  );
}

export const VERIFY_META: Record<VerificationStatus, { es: string; en: string; tone: string }> = {
  verified: { es: 'Verificado', en: 'Verified', tone: 'var(--st-confirmed)' },
  reference: { es: 'Referencia', en: 'Reference', tone: 'var(--accent)' },
  estimate: { es: 'Estimación', en: 'Estimate', tone: 'var(--st-estimate)' },
  unverified: { es: 'Sin verificar', en: 'Unverified', tone: 'var(--st-pending)' },
};

export function VerifyBadge({ status, className }: { status: VerificationStatus; className?: string }) {
  const { lang } = useI18n();
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-2 py-0.5 text-[11px] font-medium text-fg-muted hairline', className)}>
      <span className="inline-block size-1.5 rounded-full" style={{ background: VERIFY_META[status].tone }} />
      {VERIFY_META[status][lang]}
    </span>
  );
}
