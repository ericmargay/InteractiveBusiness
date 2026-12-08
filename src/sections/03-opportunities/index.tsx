// 03 · Problems and opportunities: findings from the assessment + interactive sales funnel.
import * as React from 'react';
import { DetailsToggle, Note, SectionHeader, SectionShell } from '@/components/common/Layout';
import { useI18n } from '@/lib/i18n';
import { useDerived, useMode } from '@/state/hooks';
import { Funnel, type FunnelView } from './Funnel';
import { OpportunityCards } from './OpportunityCards';
import { Projection } from './Projection';
import { StageControls } from './StageControls';

export default function OpportunitiesSection() {
  const { t } = useI18n();
  const mode = useMode();
  const presenting = mode === 'presentation';
  const d = useDerived();
  const [view, setView] = React.useState<FunnelView>('compare');
  const fc = d.funnel.consistency;

  return (
    <SectionShell wide>
      <SectionHeader
        n={3}
        eyebrow={t('Diagnóstico', 'Diagnosis')}
        title={t('Problemas y oportunidades', 'Problems and opportunities')}
        subtitle={t(
          'Dónde se pierden hoy los prospectos y en qué etapas pueden intervenir los agentes. Las mejoras del embudo optimizado son supuestos editables, no resultados garantizados.',
          'Where leads are lost today and at which stages agents can help. Optimized-funnel improvements are editable assumptions, not guaranteed results.',
        )}
        actions={<DetailsToggle />}
      />

      <OpportunityCards presenting={presenting} />

      <div className="mt-12 mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">{t('Embudo comercial', 'Sales funnel')}</h2>
          <p className="mt-1 text-[13px] text-fg-muted">
            {t('Prospectos → Contactados → Calificados → Visitas agendadas → Visitas realizadas → Operaciones cerradas', 'Leads → Contacted → Qualified → Viewings booked → Viewings completed → Closed deals')}
          </p>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.55fr_1fr]">
        <Funnel current={d.funnel.current} optimized={d.funnel.optimized} view={view} onView={setView} presenting={presenting} />
        <Projection presenting={presenting} />
      </div>

      {fc.consistent === false && (
        <Note tone="warning" className="mt-4">
          {t(
            'El producto de las tasas por etapa no coincide con la conversión global capturada en el diagnóstico. Ajuste las tasas actuales o la conversión global para que ambos métodos partan de la misma base.',
            'The product of stage rates does not match the overall conversion captured in the assessment. Adjust current rates or overall conversion so both methods start from the same baseline.',
          )}
        </Note>
      )}

      <div className="mt-8">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-[15px] font-semibold tracking-tight">{t('Tasas de conversión por etapa', 'Conversion rate by stage')}</h3>
          <span className="text-[12px] text-fg-muted">
            {t('Las tasas actuales se guardan en el diagnóstico (estimación del cliente).', 'Current rates are saved in the assessment (client estimate).')}
          </span>
        </div>
        <StageControls />
      </div>
    </SectionShell>
  );
}
