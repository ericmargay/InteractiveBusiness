import * as React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { AlertTriangle, FlaskConical, Info } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { useApp } from '@/state/store';
import { useMode } from '@/state/hooks';

/** Outer wrapper of every section: consistent width/padding; roomier in presentation mode. */
export function SectionShell({ children, className, wide }: { children: React.ReactNode; className?: string; wide?: boolean }) {
  return (
    <div
      className={cn(
        'mx-auto w-full px-5 pb-28 pt-8 sm:px-8 md:pt-10',
        wide ? 'max-w-[1440px]' : 'max-w-[1280px]',
        'present:pt-14 present:md:px-12',
        className,
      )}
    >
      {children}
    </div>
  );
}

export function SectionHeader({
  n,
  eyebrow,
  title,
  subtitle,
  actions,
  className,
}: {
  n?: number;
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.header
      initial={reduce ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className={cn('mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between', className)}
    >
      <div className="max-w-3xl">
        {(n !== undefined || eyebrow) && (
          <div className="mb-3 flex items-center gap-2 text-[12px] font-medium uppercase tracking-[0.14em] text-fg-subtle">
            {n !== undefined && <span className="tabular text-accent">{String(n).padStart(2, '0')}</span>}
            {eyebrow}
          </div>
        )}
        <h1 className="text-balance text-3xl font-semibold tracking-[-0.03em] text-fg md:text-[40px] md:leading-[1.08] present:md:text-5xl">{title}</h1>
        {subtitle && <p className="mt-3 max-w-2xl text-pretty text-[15px] leading-relaxed text-fg-muted present:text-[17px]">{subtitle}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </motion.header>
  );
}

export function Stat({
  label,
  value,
  sub,
  tone,
  size = 'md',
  className,
  icon,
}: {
  label: React.ReactNode;
  value: React.ReactNode;
  sub?: React.ReactNode;
  tone?: 'positive' | 'negative' | 'accent' | 'warning' | 'muted';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  icon?: React.ReactNode;
}) {
  const color = tone === 'positive' ? 'text-positive' : tone === 'negative' ? 'text-negative' : tone === 'accent' ? 'text-accent' : tone === 'warning' ? 'text-warning' : tone === 'muted' ? 'text-fg-muted' : 'text-fg';
  const sz = size === 'xl' ? 'text-5xl md:text-6xl' : size === 'lg' ? 'text-[26px] md:text-[30px]' : size === 'sm' ? 'text-lg' : 'text-[22px]';
  return (
    <div className={cn('flex min-w-0 flex-col gap-1', className)}>
      <div className="flex items-center gap-1.5 text-[12px] font-medium text-fg-muted">
        {icon}
        {label}
      </div>
      <div className={cn('tabular break-words font-semibold leading-[1.1] tracking-[-0.02em]', sz, color)}>{value}</div>
      {sub && <div className="text-[12px] leading-snug text-fg-subtle">{sub}</div>}
    </div>
  );
}

/** Card with a stat inside. */
export function StatCard(props: React.ComponentProps<typeof Stat> & { cardClassName?: string }) {
  const { cardClassName, ...rest } = props;
  return (
    <Card className={cn('p-5', cardClassName)}>
      <Stat {...rest} />
    </Card>
  );
}

export function Note({ children, tone = 'info', className }: { children: React.ReactNode; tone?: 'info' | 'warning' | 'sim'; className?: string }) {
  const Icon = tone === 'warning' ? AlertTriangle : tone === 'sim' ? FlaskConical : Info;
  return (
    <div
      className={cn(
        'flex items-start gap-2.5 rounded-xl px-3.5 py-2.5 text-[12.5px] leading-relaxed',
        tone === 'warning' ? 'bg-warning-soft text-fg' : tone === 'sim' ? 'bg-accent-soft text-fg' : 'bg-surface-2 text-fg-muted hairline',
        className,
      )}
    >
      <Icon className={cn('mt-0.5 size-4 shrink-0', tone === 'warning' ? 'text-warning' : tone === 'sim' ? 'text-accent' : 'text-fg-subtle')} />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

/** Content for the detailed (consulting) view. In presentation mode it is hidden unless "show details" is on. */
export function Detail({ children, fallback = null }: { children: React.ReactNode; fallback?: React.ReactNode }) {
  const mode = useMode();
  const show = useApp((s) => s.ui.showDetails);
  if (mode === 'presentation' && !show) return <>{fallback}</>;
  return <>{children}</>;
}

/**
 * Presentation mode shows only the presentation: no details/settings button on screen.
 * (The presenter can still toggle details with the D key.) Consulting mode shows everything already.
 */
export function DetailsToggle() {
  return null;
}

/** Tool actions (exports, load demo, simulator wiring…) that only belong to consulting mode. */
export function ToolOnly({ children }: { children: React.ReactNode }) {
  const mode = useMode();
  return mode === 'consulting' ? <>{children}</> : null;
}

export function Panel({ title, description, children, className, actions }: { title?: React.ReactNode; description?: React.ReactNode; children: React.ReactNode; className?: string; actions?: React.ReactNode }) {
  return (
    <Card className={cn('p-5', className)}>
      {(title || actions) && (
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            {title && <h3 className="text-[15px] font-semibold tracking-tight">{title}</h3>}
            {description && <p className="mt-1 text-[13px] leading-relaxed text-fg-muted">{description}</p>}
          </div>
          {actions}
        </div>
      )}
      {children}
    </Card>
  );
}

/** Shown when a result cannot be computed because inputs are pending. */
export function PendingBlock({ missing, className }: { missing: string[]; className?: string }) {
  const { t } = useI18n();
  const loadDemo = useApp((s) => s.loadDemo);
  return (
    <div className={cn('flex flex-col items-start gap-3 rounded-2xl border border-dashed border-border-strong p-6', className)}>
      <div className="text-sm font-medium">{t('Faltan datos para calcular este resultado', 'Data missing to compute this result')}</div>
      <div className="flex flex-wrap gap-1.5">
        {missing.map((m) => (
          <span key={m} className="rounded-full bg-surface-2 px-2 py-0.5 text-[12px] text-fg-muted hairline">
            {m}
          </span>
        ))}
      </div>
      <ToolOnly>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" onClick={() => useApp.getState().setUi({ sectionId: 'diagnosis' })}>
            {t('Ir al diagnóstico', 'Go to assessment')}
          </Button>
          <Button size="sm" variant="ghost" onClick={() => loadDemo('fillPending')}>
            {t('Completar pendientes con supuestos de demostración', 'Fill pending with demo assumptions')}
          </Button>
        </div>
      </ToolOnly>
    </div>
  );
}

export function SimulationBanner({ children }: { children?: React.ReactNode }) {
  const { t } = useI18n();
  return (
    <Note tone="sim">
      <strong className="font-semibold">{t('Simulación funcional con datos sintéticos.', 'Functional simulation with synthetic data.')}</strong>{' '}
      {children ?? t('No es una integración real: no se envían mensajes ni se modifica ningún CRM.', 'Not a real integration: no messages are sent and no CRM is modified.')}
    </Note>
  );
}
