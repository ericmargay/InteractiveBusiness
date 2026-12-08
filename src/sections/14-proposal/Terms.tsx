import { Building2, CreditCard, Receipt } from 'lucide-react';
import { Segmented } from '@/components/ui/segmented';
import { Switch } from '@/components/ui/switch';
import { Input, Textarea } from '@/components/ui/input';
import { NumberField } from '@/components/common/NumberField';
import { FieldRow } from '@/components/common/Fields';
import { Note, Panel } from '@/components/common/Layout';
import { useI18n } from '@/lib/i18n';
import { useDerived } from '@/state/hooks';
import type { ProposalState } from '@/state/schema';
import { useApp } from '@/state/store';

type BillingMode = ProposalState['cloudBilling'];

export function BillingExplainer() {
  const { t } = useI18n();
  const rows: [string, string, string][] = [
    [t('Incluido en la mensualidad', 'Included in the monthly fee'), t('Se integra a una sola cuota mensual del proveedor. No se vuelve a sumar aparte.', 'Bundled into a single monthly fee from the provider. Not added again separately.'), 'var(--positive)'],
    [t('Facturado por separado', 'Billed separately'), t('El proveedor lo factura al costo, como línea independiente.', 'The provider invoices it at cost, as a separate line.'), 'var(--accent)'],
    [t('Pago directo a terceros', 'Paid directly to third parties'), t('El cliente paga directamente a Meta, al proveedor de nube o de IA, o compra el equipo.', 'The client pays Meta, the cloud or AI provider directly, or buys the equipment.'), 'var(--fg-subtle)'],
  ];
  return (
    <div className="grid gap-2 sm:grid-cols-3">
      {rows.map(([title, body, color]) => (
        <div key={title} className="rounded-xl bg-surface-2 p-3 hairline">
          <div className="flex items-center gap-2 text-[12.5px] font-medium">
            <span className="size-2 rounded-full" style={{ background: color }} />
            {title}
          </div>
          <p className="mt-1 text-[12px] leading-relaxed text-fg-muted">{body}</p>
        </div>
      ))}
      <p className="text-[12px] leading-relaxed text-fg-muted sm:col-span-3">
        {t(
          'En cualquiera de las tres modalidades, el simulador financiero cuenta cada costo una sola vez.',
          'In all three modes, the financial simulator counts each cost exactly once.',
        )}
      </p>
    </div>
  );
}

export function TermsPanel() {
  const { t, money } = useI18n();
  const d = useDerived();
  const p = useApp((s) => s.session.proposal);
  const meta = useApp((s) => s.session.meta);
  const infraMode = useApp((s) => s.session.infraMode);
  const mutate = useApp((s) => s.mutate);
  const set = <K extends keyof ProposalState>(k: K, v: ProposalState[K]) => mutate((s) => void (s.proposal[k] = v));
  const billingOptions = [
    { value: 'clientAccount' as BillingMode, label: t('Pago directo', 'Direct') },
    { value: 'separate' as BillingMode, label: t('Por separado', 'Separate') },
    { value: 'included' as BillingMode, label: t('Incluido', 'Included') },
  ];
  const ai = d.arch[infraMode].aiMonthly;

  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <Panel title={<span className="flex items-center gap-2"><Building2 className="size-4 text-fg-muted" />{t('Alcance e infraestructura', 'Scope and infrastructure')}</span>}>
        <div className="grid gap-4 sm:grid-cols-2">
          <FieldRow label={t('Sucursales', 'Branches')}>
            <NumberField kind="integer" min={1} value={p.branches} onChange={(v) => v !== null && set('branches', Math.max(1, v))} />
          </FieldRow>
          <FieldRow label={t('Usuarios del sistema', 'System users')} hint={t('Vacío = número de empleados del diagnóstico.', 'Empty = number of employees from the assessment.')}>
            <NumberField kind="integer" min={1} allowNull value={p.users} onChange={(v) => set('users', v === null ? null : Math.max(1, v))} />
          </FieldRow>
          <FieldRow className="sm:col-span-2" label={t('Propiedad de la infraestructura', 'Infrastructure ownership')}>
            <Segmented
              value={p.infraOwnership}
              onChange={(v) =>
                mutate((s) => {
                  s.proposal.infraOwnership = v;
                  s.proposal.cloudBilling = v === 'client' ? 'clientAccount' : 'separate';
                })
              }
              options={[
                { value: 'client', label: t('Propiedad del cliente', 'Client-owned') },
                { value: 'managed', label: t('Administrada por el proveedor', 'Provider-managed') },
              ]}
            />
          </FieldRow>
          {p.infraOwnership === 'managed' && (
            <FieldRow label={t('Margen de administración', 'Management margin')} hint={t('Sobre la amortización del equipo.', 'On equipment amortization.')}>
              <NumberField kind="percent" decimals={1} min={0} value={p.managedMarginPct} onChange={(v) => v !== null && set('managedMarginPct', v)} />
            </FieldRow>
          )}
          <p className="text-[12px] leading-relaxed text-fg-muted sm:col-span-2">
            {p.infraOwnership === 'client'
              ? t('El cliente compra el equipo (solo después de la fase 3) y contrata los servicios a su nombre.', 'The client buys the equipment (only after phase 3) and contracts services in its own name.')
              : t('El proveedor aporta y administra el equipo por una cuota mensual; el equipo sigue siendo del proveedor.', 'The provider supplies and manages the equipment for a monthly fee; it remains the provider’s property.')}
          </p>
          <FieldRow className="sm:col-span-2" label={t('Servicios de nube', 'Cloud services')}>
            <Segmented value={p.cloudBilling} onChange={(v) => set('cloudBilling', v)} options={billingOptions} />
          </FieldRow>
          <FieldRow className="sm:col-span-2" label={`${t('Consumo de IA', 'AI consumption')} · ${ai === null ? t('pendiente', 'pending') : `${money(ai)}/${t('mes', 'mo')}`}`}>
            <Segmented value={p.aiBilling} onChange={(v) => set('aiBilling', v)} options={billingOptions} />
          </FieldRow>
          {p.aiBilling === 'included' && (
            <FieldRow label={t('Tope incluido de IA al mes', 'Monthly AI cap included')} hint={t('El excedente se factura por separado.', 'Overage is billed separately.')}>
              <NumberField kind="currency" min={0} value={p.aiIncludedCap} onChange={(v) => v !== null && set('aiIncludedCap', v)} />
            </FieldRow>
          )}
        </div>
        <div className="mt-4">
          <BillingExplainer />
        </div>
      </Panel>

      <div className="flex flex-col gap-4">
        <Panel title={<span className="flex items-center gap-2"><CreditCard className="size-4 text-fg-muted" />{t('Alternativas de contratación', 'Contracting alternatives')}</span>}>
          <Segmented
            className="flex w-full flex-wrap"
            value={p.paymentPlan}
            onChange={(v) => set('paymentPlan', v)}
            options={[
              { value: 'phased', label: t('Por fases', 'Phased') },
              { value: 'oneTime', label: t('Pago único', 'Single payment') },
              { value: 'license', label: t('Licenciamiento', 'Licensing') },
              { value: 'pilot', label: t('Piloto limitado', 'Limited pilot') },
            ]}
          />
          <p className="mt-3 text-[12.5px] leading-relaxed text-fg-muted">
            {
              {
                phased: t('Cada fase se factura al iniciarla y solo continúa con aprobación.', 'Each phase is billed when it starts and only continues with approval.'),
                oneTime: t('La implementación se paga en un solo pago a la firma.', 'The implementation is paid in a single payment at signing.'),
                license: t('Anticipo y el resto en pagos mensuales con costo de financiamiento.', 'Down payment and the rest in monthly installments with a financing cost.'),
                pilot: t('Se contrata solo el piloto (fases 0–2); el resto únicamente si el piloto se aprueba.', 'Only the pilot (phases 0–2) is contracted; the rest only if the pilot is approved.'),
              }[p.paymentPlan]
            }
          </p>
          {p.paymentPlan === 'license' && (
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <FieldRow label={t('Anticipo', 'Down payment')}>
                <NumberField kind="percent" decimals={0} min={0} max={1} value={p.licenseUpfrontPct} onChange={(v) => v !== null && set('licenseUpfrontPct', v)} />
              </FieldRow>
              <FieldRow label={t('Meses', 'Months')}>
                <NumberField kind="integer" min={6} max={60} value={p.licenseMonths} onChange={(v) => v !== null && set('licenseMonths', Math.min(60, Math.max(6, v)))} />
              </FieldRow>
              <FieldRow label={t('Costo de financiamiento', 'Financing cost')}>
                <NumberField kind="percent" decimals={1} min={0} value={p.licenseFinancingPct} onChange={(v) => v !== null && set('licenseFinancingPct', v)} />
              </FieldRow>
            </div>
          )}
        </Panel>

        <Panel title={<span className="flex items-center gap-2"><Receipt className="size-4 text-fg-muted" />{t('Condiciones comerciales', 'Commercial terms')}</span>}>
          <div className="grid gap-4 sm:grid-cols-3">
            <FieldRow label={t('Descuento sobre implementación', 'Discount on implementation')}>
              <NumberField kind="percent" decimals={1} min={0} max={1} value={p.discountPct} onChange={(v) => v !== null && set('discountPct', v)} />
            </FieldRow>
            <FieldRow label={t('IVA', 'VAT')}>
              <NumberField kind="percent" decimals={0} min={0} max={1} value={p.taxRate} onChange={(v) => v !== null && set('taxRate', v)} />
            </FieldRow>
            <FieldRow label={t('Vigencia (días)', 'Validity (days)')}>
              <NumberField kind="integer" min={1} value={p.validityDays} onChange={(v) => v !== null && set('validityDays', Math.max(1, v))} />
            </FieldRow>
            <FieldRow label={t('Versión de la propuesta', 'Proposal version')}>
              <Input value={meta.proposalVersion} onChange={(e) => mutate((s) => void (s.meta.proposalVersion = e.target.value))} />
            </FieldRow>
            <label className="flex items-center gap-2.5 text-[13px] sm:col-span-2 sm:self-end sm:pb-2">
              <Switch checked={p.includeTaxInROI} onCheckedChange={(v) => set('includeTaxInROI', v)} />
              {t('Incluir IVA en el análisis financiero', 'Include VAT in the financial analysis')}
            </label>
            <FieldRow className="sm:col-span-3" label={t('Notas de la propuesta', 'Proposal notes')}>
              <Textarea value={p.notes} onChange={(e) => set('notes', e.target.value)} placeholder={t('Supuestos, exclusiones o acuerdos de la reunión…', 'Assumptions, exclusions or meeting agreements…')} />
            </FieldRow>
          </div>
          {!p.includeTaxInROI && (
            <Note className="mt-3">{t('El ROI se calcula antes de IVA (normalmente acreditable para la empresa).', 'ROI is computed before VAT (usually creditable for the company).')}</Note>
          )}
        </Panel>
      </div>
    </div>
  );
}
