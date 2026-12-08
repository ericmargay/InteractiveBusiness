// Section 14 — Commercial configurator. Opens with the scope ladder (austere → enterprise)
// so the client sees the most austere price and its scope first, then what each step adds.
import { FileWarning } from 'lucide-react';
import { Detail, DetailsToggle, SectionHeader, SectionShell } from '@/components/common/Layout';
import { useI18n } from '@/lib/i18n';
import { ScopeLadder } from './ScopeLadder';
import { ExtrasPanel, ModuleBuilder } from './Builder';
import { BreakdownPanel, MarketRanges, SchedulePanel, SelectionSummary } from './Breakdown';
import { TermsPanel } from './Terms';

export default function ProposalSection() {
  const { t } = useI18n();
  return (
    <SectionShell wide>
      <SectionHeader
        n={14}
        eyebrow={t('Configurador comercial', 'Commercial configurator')}
        title={t('Empiece austero. Crezca cuando los resultados lo justifiquen.', 'Start austere. Grow when results justify it.')}
        subtitle={t(
          'Cuatro niveles acumulativos con su precio y su alcance en el mismo lugar. Cada incremento muestra qué agrega, qué deja fuera y cuántas operaciones adicionales lo pagan.',
          'Four cumulative levels with price and scope side by side. Each step shows what it adds, what it leaves out and how many additional deals pay for it.',
        )}
        actions={
          <>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-warning-soft px-2.5 py-1 text-[12px] font-medium text-warning">
              <FileWarning className="size-3.5" /> {t('Propuesta preliminar hasta confirmar alcance', 'Preliminary until scope is confirmed')}
            </span>
            <DetailsToggle />
          </>
        }
      />
      <div className="flex flex-col gap-8">
        <ScopeLadder />
        <SelectionSummary />
        <Detail
          fallback={
            <div className="grid gap-4 lg:grid-cols-2">
              <BreakdownPanel />
              <SchedulePanel />
            </div>
          }
        >
          <ModuleBuilder />
          <ExtrasPanel />
          <TermsPanel />
          <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
            <BreakdownPanel />
            <div className="flex flex-col gap-4">
              <SchedulePanel />
              <MarketRanges />
            </div>
          </div>
        </Detail>
      </div>
    </SectionShell>
  );
}
