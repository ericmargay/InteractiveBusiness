import * as React from 'react';
import { ArrowRight, MessageSquare, Plus, Trash2 } from 'lucide-react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Detail, Note, Panel, PendingBlock, Stat } from '@/components/common/Layout';
import { FieldRow } from '@/components/common/Fields';
import { NumberField } from '@/components/common/NumberField';
import { ChartFrame } from '@/components/charts/ChartFrame';
import { AXIS, Legend, ROLE, SERIES, compactTick, makeTooltip } from '@/components/charts/theme';
import { AGENT_BY_ID } from '@/config/agents';
import { FIELD_BY_ID } from '@/config/assessment';
import { costPerAgent, volumeSensitivity } from '@/engine/ai';
import { useI18n } from '@/lib/i18n';
import { cn, uid } from '@/lib/utils';
import { useDerived, useMutate, useSession } from '@/state/hooks';
import type { AiState } from '@/state/schema';
import { CellText } from './shared';

const PROFILE_COLORS = [SERIES.s1, SERIES.s2, SERIES.s3, SERIES.s7, SERIES.s5, SERIES.s4];

export function AiTab() {
  const { t, l, lang, money, num, pct, tokens } = useI18n();
  const s = useSession();
  const mutate = useMutate();
  const d = useDerived();
  const ai = s.ai;
  const fx = s.meta.fx.rate;
  const leads = ai.leadsOverride ?? d.leads;
  const r = d.ai.asConfigured;
  const set = <K extends keyof AiState>(k: K, v: AiState[K]) => mutate((x) => void (x.ai[k] = v));
  const shareSum = ai.profiles.reduce((a, p) => a + p.share, 0);
  const shareOk = Math.abs(shareSum - 1) < 0.005;

  const sens = React.useMemo(() => {
    const a = volumeSensitivity(ai, leads, { fx });
    const b = volumeSensitivity(ai, leads, { fx, forceExternal: true });
    return a.map((x, i) => ({ multiplier: x.multiplier, leads: x.leads, configured: x.totalMXN, external: b[i]?.totalMXN ?? 0 }));
  }, [ai, leads, fx]);

  const perAgent = r ? costPerAgent(r.totalMXN, d.agentWeights) : [];
  const toDisp = (v: number) => (s.meta.currency === 'USD' ? v / fx : v);

  return (
    <div className="flex flex-col gap-5">
      {/* One message ≠ one model call */}
      <Card className="overflow-hidden p-5">
        <div className="flex flex-col items-stretch gap-3 md:flex-row md:items-center">
          <div className="flex items-center gap-3 rounded-xl bg-surface-2 px-4 py-3 hairline">
            <MessageSquare className="size-5 text-accent" />
            <div>
              <div className="text-[13px] font-medium">{t('1 mensaje del prospecto', '1 lead message')}</div>
              <div className="text-[11.5px] text-fg-muted">{t('no equivale a 1 llamada al modelo', 'is not 1 model call')}</div>
            </div>
          </div>
          <ArrowRight className="hidden size-4 shrink-0 text-fg-subtle md:block" />
          <div className="flex flex-1 flex-wrap gap-2">
            {Array.from({ length: Math.max(1, Math.min(6, Math.round(ai.callsPerMessage))) }, (_, i) => (
              <div key={i} className="rounded-lg px-3 py-2 text-[12px] hairline" style={{ background: 'var(--accent-soft)' }}>
                {[t('Planear', 'Plan'), t('Consultar CRM', 'Query CRM'), t('Buscar inventario', 'Search inventory'), t('Redactar', 'Draft'), t('Verificar', 'Verify'), t('Registrar', 'Log')][i]}
              </div>
            ))}
          </div>
          <div className="text-[12.5px] leading-relaxed text-fg-muted md:max-w-72">
            {t(
              `≈ ${num(ai.callsPerMessage, 1)} llamadas por mensaje, cada una con ${num(ai.inputTokens + ai.contextTokens)} tokens de entrada (mensaje + contexto y herramientas) y ${num(ai.outputTokens)} de salida.`,
              `≈ ${num(ai.callsPerMessage, 1)} calls per message, each with ${num(ai.inputTokens + ai.contextTokens)} input tokens (message + context and tools) and ${num(ai.outputTokens)} output.`,
            )}
          </div>
        </div>
      </Card>

      {r ? (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
          <Card className="col-span-2 p-4 md:col-span-1 xl:col-span-2">
            <Stat label={t('Costo total mensual estimado', 'Estimated total monthly cost')} value={money(r.totalMXN)} sub={`$${num(r.totalUSD, 0)} USD · ${t('incluye contingencia', 'includes contingency')} ${pct(ai.contingency, 0)}`} tone="accent" />
          </Card>
          <Card className="p-4">
            <Stat size="sm" label={t('Tokens al mes', 'Tokens per month')} value={tokens(r.tokensTotal)} sub={`${num(r.totalCalls)} ${t('llamadas', 'calls')}`} />
          </Card>
          <Card className="p-4">
            <Stat size="sm" label={t('Por conversación', 'Per conversation')} value={money(r.perConversationMXN, { decimals: 2 })} />
          </Card>
          <Card className="p-4">
            <Stat size="sm" label={t('Por prospecto', 'Per lead')} value={money(r.perLeadMXN, { decimals: 2 })} />
          </Card>
          <Card className="p-4">
            <Stat size="sm" label={t('Local / externo', 'Local / external')} value={`${pct(r.localShare, 0)} / ${pct(r.externalShare, 0)}`} sub={`${t('Ahorro hipotético local', 'Hypothetical local savings')}: ${money(r.localSavingsMXN)}`} />
          </Card>
        </div>
      ) : (
        <PendingBlock missing={[l(FIELD_BY_ID.monthlyLeads.label)]} />
      )}

      <div className="grid gap-5 lg:grid-cols-12">
        <Panel className="lg:col-span-5" title={t('Volumen y tokens', 'Volume and tokens')} description={t('Simulador independiente del proveedor. Todos los valores son supuestos editables.', 'Provider-independent simulator. All values are editable assumptions.')}>
          <div className="flex flex-col gap-4">
            <label className="flex items-center gap-2.5 text-[13px] text-fg-muted">
              <Switch checked={ai.leadsOverride === null} onCheckedChange={(v) => set('leadsOverride', v ? null : (d.leads ?? 500))} />
              {t('Usar prospectos del diagnóstico', 'Use leads from the assessment')} ({d.leads === null ? t('pendiente', 'pending') : num(d.leads)})
            </label>
            {ai.leadsOverride !== null && (
              <FieldRow label={t('Prospectos mensuales (simulación)', 'Monthly leads (simulation)')}>
                <NumberField kind="integer" value={ai.leadsOverride} onChange={(v) => set('leadsOverride', v ?? 0)} min={0} />
              </FieldRow>
            )}
            <div className="grid grid-cols-2 gap-3">
              <FieldRow label={t('Conversaciones por prospecto', 'Conversations per lead')}>
                <NumberField value={ai.conversationsPerLead} decimals={2} onChange={(v) => set('conversationsPerLead', v ?? 0)} min={0} />
              </FieldRow>
              <FieldRow label={t('Mensajes por conversación', 'Messages per conversation')}>
                <NumberField value={ai.messagesPerConversation} decimals={1} onChange={(v) => set('messagesPerConversation', v ?? 0)} min={0} />
              </FieldRow>
              <FieldRow label={t('Llamadas al modelo por mensaje', 'Model calls per message')} hint={t('Pasos de los agentes: planear, consultar herramientas, redactar, verificar.', 'Agent steps: planning, tool calls, drafting, checking.')}>
                <NumberField value={ai.callsPerMessage} decimals={1} onChange={(v) => set('callsPerMessage', v ?? 0)} min={0} />
              </FieldRow>
              <FieldRow label={t('Tokens de entrada por llamada', 'Input tokens per call')}>
                <NumberField kind="integer" value={ai.inputTokens} onChange={(v) => set('inputTokens', v ?? 0)} min={0} />
              </FieldRow>
              <FieldRow label={t('Tokens de salida por llamada', 'Output tokens per call')}>
                <NumberField kind="integer" value={ai.outputTokens} onChange={(v) => set('outputTokens', v ?? 0)} min={0} />
              </FieldRow>
              <FieldRow label={t('Tokens extra (contexto y herramientas)', 'Extra tokens (context and tools)')}>
                <NumberField kind="integer" value={ai.contextTokens} onChange={(v) => set('contextTokens', v ?? 0)} min={0} />
              </FieldRow>
              <FieldRow label={t('Tareas internas al mes', 'Internal tasks per month')} hint={t('Reportes, actualizaciones de CRM, clasificación, seguimiento programado.', 'Reports, CRM updates, classification, scheduled follow-ups.')}>
                <NumberField kind="integer" value={ai.internalTasks} onChange={(v) => set('internalTasks', v ?? 0)} min={0} />
              </FieldRow>
              <FieldRow label={t('Llamadas por tarea interna', 'Calls per internal task')}>
                <NumberField value={ai.callsPerTask} decimals={1} onChange={(v) => set('callsPerTask', v ?? 0)} min={0} />
              </FieldRow>
              <FieldRow label={t('Tokens de embeddings al mes', 'Embedding tokens per month')}>
                <NumberField kind="integer" value={ai.embeddingTokens} onChange={(v) => set('embeddingTokens', v ?? 0)} min={0} />
              </FieldRow>
              <FieldRow label={t('Embeddings: USD por 1M', 'Embeddings: USD per 1M')}>
                <NumberField kind="usd" decimals={3} value={ai.embeddingPricePerM} onChange={(v) => set('embeddingPricePerM', v ?? 0)} min={0} />
              </FieldRow>
              <FieldRow label={t('Reintentos', 'Retries')}>
                <NumberField kind="percent" decimals={1} value={ai.retryRate} onChange={(v) => set('retryRate', v ?? 0)} min={0} max={1} />
              </FieldRow>
              <FieldRow label={t('Margen de contingencia', 'Contingency margin')}>
                <NumberField kind="percent" decimals={1} value={ai.contingency} onChange={(v) => set('contingency', v ?? 0)} min={0} />
              </FieldRow>
            </div>
          </div>
        </Panel>

        <div className="flex flex-col gap-5 lg:col-span-7">
          <Panel
            title={t('Perfiles de modelos y enrutamiento', 'Model profiles and routing')}
            description={t('Precios ilustrativos en USD por millón de tokens; verifíquelos en las páginas oficiales de cada proveedor.', 'Illustrative prices in USD per million tokens; verify them on each provider’s official page.')}
            actions={
              <Button
                size="sm"
                variant="ghost"
                onClick={() =>
                  mutate((x) =>
                    void x.ai.profiles.push({ id: uid('model'), name: { es: 'Modelo nuevo', en: 'New model' }, inputPerM: 1, outputPerM: 4, share: 0, isLocal: false }),
                  )
                }
              >
                <Plus /> {t('Perfil', 'Profile')}
              </Button>
            }
          >
            <div className="-mx-2 overflow-x-auto scrollbar-thin">
              <table className="w-full min-w-[620px] text-[13px]">
                <thead>
                  <tr className="text-left text-[11.5px] text-fg-muted">
                    <th className="px-2 pb-2 font-medium">{t('Perfil', 'Profile')}</th>
                    <th className="px-2 pb-2 text-right font-medium">{t('Entrada $/1M', 'Input $/1M')}</th>
                    <th className="px-2 pb-2 text-right font-medium">{t('Salida $/1M', 'Output $/1M')}</th>
                    <th className="px-2 pb-2 text-right font-medium">{t('% solicitudes', '% requests')}</th>
                    <th className="px-2 pb-2 text-center font-medium">{t('Local', 'Local')}</th>
                    <th className="px-2 pb-2 text-right font-medium">{t('Al mes', 'Per month')}</th>
                    <th className="px-2 pb-2" />
                  </tr>
                </thead>
                <tbody>
                  {ai.profiles.map((p, i) => {
                    const res = r?.profiles.find((x) => x.id === p.id);
                    const upd = (patch: Partial<(typeof ai.profiles)[number]>) =>
                      mutate((x) => {
                        const y = x.ai.profiles.find((z) => z.id === p.id);
                        if (y) Object.assign(y, patch);
                      });
                    return (
                      <tr key={p.id} className="border-t border-border">
                        <td className="min-w-60 px-1 py-1">
                          <div className="flex items-center gap-2">
                            <span className="ml-1 inline-block size-2.5 shrink-0 rounded-[3px]" style={{ background: PROFILE_COLORS[i % PROFILE_COLORS.length] }} />
                            <CellText value={p.name[lang]} onChange={(v) => upd({ name: { ...p.name, [lang]: v } })} aria-label={t('Nombre del perfil', 'Profile name')} />
                          </div>
                        </td>
                        <td className="w-28 px-1 py-1">
                          <NumberField size="sm" kind="usd" decimals={3} value={p.inputPerM} onChange={(v) => upd({ inputPerM: v ?? 0 })} min={0} disabled={p.isLocal} />
                        </td>
                        <td className="w-28 px-1 py-1">
                          <NumberField size="sm" kind="usd" decimals={3} value={p.outputPerM} onChange={(v) => upd({ outputPerM: v ?? 0 })} min={0} disabled={p.isLocal} />
                        </td>
                        <td className="w-24 px-1 py-1">
                          <NumberField size="sm" kind="percent" decimals={1} value={p.share} onChange={(v) => upd({ share: Math.max(0, Math.min(1, v ?? 0)) })} min={0} max={1} />
                        </td>
                        <td className="px-2 py-1 text-center">
                          <Switch checked={p.isLocal} onCheckedChange={(v) => upd({ isLocal: v })} aria-label={t('Modelo local', 'Local model')} />
                        </td>
                        <td className="tabular px-2 py-1 text-right font-medium">{res ? (p.isLocal ? <span className="text-fg-muted">{t('$0 en API', '$0 API')}</span> : money(res.costMXN)) : '—'}</td>
                        <td className="px-1 py-1 text-right">
                          <button
                            type="button"
                            disabled={ai.profiles.length <= 1}
                            onClick={() => mutate((x) => void (x.ai.profiles = x.ai.profiles.filter((z) => z.id !== p.id)))}
                            className="rounded-md p-1.5 text-fg-subtle hover:bg-surface-2 hover:text-negative disabled:opacity-30"
                            aria-label={t('Eliminar perfil', 'Delete profile')}
                          >
                            <Trash2 className="size-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <div className={cn('text-[12.5px]', shareOk ? 'text-fg-muted' : 'text-warning')}>
                {t('Suma de enrutamiento', 'Routing total')}: <span className="tabular font-medium">{pct(shareSum, 1)}</span>
                {!shareOk && ` · ${t('se normaliza al 100% para el cálculo', 'normalized to 100% for the calculation')}`}
              </div>
              {!shareOk && (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() =>
                    mutate((x) => {
                      const sum = x.ai.profiles.reduce((a, p) => a + p.share, 0) || 1;
                      for (const p of x.ai.profiles) p.share = Math.round((p.share / sum) * 1000) / 1000;
                    })
                  }
                >
                  {t('Normalizar a 100%', 'Normalize to 100%')}
                </Button>
              )}
            </div>
            {r && (
              <div className="mt-4 flex h-3 w-full gap-[2px] overflow-hidden rounded-full bg-surface-3" aria-hidden>
                {r.profiles
                  .filter((p) => p.share > 0)
                  .map((p) => {
                    const i = ai.profiles.findIndex((x) => x.id === p.id);
                    return <div key={p.id} style={{ width: `${p.share * 100}%`, background: PROFILE_COLORS[i % PROFILE_COLORS.length] }} title={`${pct(p.share, 0)}`} />;
                  })}
              </div>
            )}
          </Panel>

          <Detail>
            <Panel title={t('Costo estimado por agente', 'Estimated cost per agent')} description={t('Reparto del costo de IA entre los agentes activos según su uso relativo (estimación).', 'AI cost split across active agents by relative usage (estimate).')}>
              {r && perAgent.length > 0 ? (
                <div className="grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
                  {perAgent.map((a) => (
                    <div key={a.id} className="flex items-center justify-between border-b border-border py-1.5 text-[13px]">
                      <span className="text-fg-muted">{l(AGENT_BY_ID[a.id as keyof typeof AGENT_BY_ID].name)}</span>
                      <span className="tabular font-medium">{money(a.monthlyMXN)}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[13px] text-fg-muted">{t('Sin agentes activos o sin volumen de prospectos.', 'No active agents or no lead volume.')}</p>
              )}
            </Panel>
          </Detail>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <ChartFrame
          className="lg:col-span-7"
          title={t('Sensibilidad ante incrementos de volumen', 'Sensitivity to volume growth')}
          description={t('Costo mensual de IA si el número de prospectos se multiplica.', 'Monthly AI cost if the number of leads multiplies.')}
          legend={
            <Legend
              items={[
                { label: t('Con procesamiento local configurado', 'With configured local processing'), color: ROLE.hybrid },
                { label: t('Todo externo', 'All external'), color: ROLE.cloud },
              ]}
            />
          }
          table={{
            columns: [t('Volumen', 'Volume'), t('Prospectos', 'Leads'), t('Con local', 'With local'), t('Todo externo', 'All external')],
            rows: sens.map((x) => [`${x.multiplier}×`, num(x.leads), money(x.configured), money(x.external)]),
          }}
          height={260}
        >
          {sens.length ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={sens} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="multiplier" type="number" domain={[0.5, 4]} ticks={[0.5, 1, 1.5, 2, 3, 4]} {...AXIS} tickFormatter={(v) => `${v}×`} />
                <YAxis {...AXIS} width={64} tickFormatter={(v) => compactTick(toDisp(v), lang)} />
                <Tooltip
                  cursor={{ stroke: 'var(--border-strong)' }}
                  content={makeTooltip({
                    title: (label, payload) => `${label}× · ${num(Number((payload[0]?.payload as { leads?: number })?.leads ?? 0))} ${t('prospectos', 'leads')}`,
                    format: (v) => money(v),
                    names: { configured: t('Con local', 'With local'), external: t('Todo externo', 'All external') },
                  })}
                />
                <Line type="monotone" dataKey="external" stroke={ROLE.cloud} strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} isAnimationActive={false} />
                <Line type="monotone" dataKey="configured" stroke={ROLE.hybrid} strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-full items-center justify-center text-[13px] text-fg-muted">{t('Faltan prospectos mensuales.', 'Monthly leads missing.')}</div>
          )}
        </ChartFrame>

        <div className="flex flex-col gap-4 lg:col-span-5">
          <Panel title={t('Suscripción personal ≠ consumo por API', 'Personal subscription ≠ API usage')}>
            <p className="text-[13px] leading-relaxed text-fg-muted">
              {t(
                'Las suscripciones de tarifa fija de las apps de chat son para uso personal e interactivo: no permiten conectar agentes automáticos al CRM ni a WhatsApp. Los agentes usan las APIs de los proveedores, que se cobran por consumo (tokens) y se facturan aparte.',
                'Flat-rate chat app subscriptions are for personal, interactive use: they cannot connect automated agents to the CRM or WhatsApp. Agents use the providers’ APIs, billed by usage (tokens) and invoiced separately.',
              )}
            </p>
          </Panel>
          <Note>
            {t(
              'Un modelo local no consume API, pero su costo está en el hardware (pestaña Local) y depende de que la memoria y la velocidad alcancen para la carga real.',
              'A local model has no API spend, but its cost sits in the hardware (Local tab) and depends on memory and speed being enough for the real workload.',
            )}
          </Note>
          {r && (
            <Card className="p-4">
              <div className="mb-2 text-[12px] font-medium text-fg-muted">{t('Desglose del cálculo', 'Calculation breakdown')}</div>
              <dl className="grid grid-cols-2 gap-y-1 text-[12.5px]">
                <dt className="text-fg-muted">{t('Llamadas por conversaciones', 'Calls from conversations')}</dt>
                <dd className="tabular text-right">{num(r.leadCalls)}</dd>
                <dt className="text-fg-muted">{t('Llamadas internas', 'Internal calls')}</dt>
                <dd className="tabular text-right">{num(r.internalCalls)}</dd>
                <dt className="text-fg-muted">{t('Total con reintentos', 'Total with retries')}</dt>
                <dd className="tabular text-right">{num(r.totalCalls)}</dd>
                <dt className="text-fg-muted">{t('Embeddings', 'Embeddings')}</dt>
                <dd className="tabular text-right">${num(r.embeddingsUSD, 2)} USD</dd>
                <dt className="text-fg-muted">{t('Contingencia', 'Contingency')}</dt>
                <dd className="tabular text-right">${num(r.contingencyUSD, 2)} USD</dd>
                <dt className="font-medium">{t('Total', 'Total')}</dt>
                <dd className="tabular text-right font-medium">
                  ${num(r.totalUSD, 2)} USD · {money(r.totalMXN)}
                </dd>
              </dl>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
