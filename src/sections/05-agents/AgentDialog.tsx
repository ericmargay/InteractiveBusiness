import { Check, Lock, X } from 'lucide-react';
import { Icon } from '@/components/common/Icon';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { AGENT_BY_ID, ALWAYS_GUARDED, AUTONOMY_LEVELS, type AgentDef, type Autonomy } from '@/config/agents';
import { MODULE_BY_ID, TIER_BY_ID, type ModuleDef } from '@/config/modules';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { AutonomyPicker, LEVEL3, LevelBars } from './AgentCard';

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-1.5 text-[11px] font-medium uppercase tracking-wider text-fg-subtle">{title}</div>
      {children}
    </div>
  );
}

export function AgentDialog({
  agent,
  module,
  open,
  onOpenChange,
  enabled,
  autonomy,
  modules,
  setup,
  monthly,
  aiMonthly,
  onToggle,
  onAutonomy,
}: {
  agent: AgentDef | null;
  module: ModuleDef | null;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  enabled: boolean;
  autonomy: Autonomy;
  modules: Record<string, boolean>;
  setup: number;
  monthly: number;
  aiMonthly: number | null;
  onToggle: (on: boolean) => void;
  onAutonomy: (a: Autonomy) => void;
}) {
  const { t, l, money } = useI18n();
  if (!agent || !module) return null;
  const tier = TIER_BY_ID[module.tier];
  const level = AUTONOMY_LEVELS.find((a) => a.level === autonomy)!;
  const reqModules = (module.requires ?? []).map((id) => MODULE_BY_ID[id]).filter((m) => m && !m.agentId);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent wide>
        <div className="flex items-start gap-4">
          <div className={cn('flex size-12 shrink-0 items-center justify-center rounded-2xl', enabled ? 'bg-accent-soft text-accent' : 'bg-surface-2 text-fg-subtle')}>
            <Icon name={agent.icon} className="size-6" />
          </div>
          <div className="min-w-0 flex-1">
            <DialogTitle>{l(agent.name)}</DialogTitle>
            <DialogDescription>{l(agent.description)}</DialogDescription>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3 rounded-xl bg-surface-2 px-4 py-3 hairline">
          <label className="flex items-center gap-2.5 text-sm font-medium">
            <Switch checked={enabled} onCheckedChange={onToggle} />
            {enabled ? t('Incluido en la propuesta', 'Included in the proposal') : t('No incluido', 'Not included')}
          </label>
          <span className="text-[12px] text-fg-muted">
            {t('Disponible desde el nivel', 'Available from tier')} <strong className="font-medium text-fg">{l(tier.name)}</strong>
          </span>
          <span className="tabular ml-auto text-[13px] text-fg-muted">
            <span className="text-fg">{money(setup)}</span> {t('implementación', 'setup')} · <span className="text-fg">{money(monthly)}</span>
            {t('/mes', '/mo')}
            {aiMonthly !== null && enabled && (
              <>
                {' '}
                · {t('IA estimada', 'Estimated AI')} <span className="text-fg">{money(aiMonthly)}</span>
                {t('/mes', '/mo')}
              </>
            )}
          </span>
        </div>

        <div className="mt-5 grid gap-5 md:grid-cols-2">
          <div className="flex flex-col gap-4 text-[13px]">
            <Block title={t('Problema que resuelve', 'Problem it solves')}>
              <p className="leading-relaxed">{l(agent.problem)}</p>
            </Block>
            <Block title={t('Impacto esperado', 'Expected impact')}>
              <p className="leading-relaxed">{l(agent.impact)}</p>
              <p className="mt-1 text-[11.5px] text-fg-subtle">{t('Objetivo, no un resultado garantizado.', 'A goal, not a guaranteed result.')}</p>
            </Block>
            <Block title={t('Herramientas', 'Tools')}>
              <div className="flex flex-wrap gap-1">
                {agent.tools.map((x, i) => (
                  <span key={i} className="rounded-full bg-surface-2 px-2 py-0.5 text-[12px] text-fg-muted hairline">
                    {l(x)}
                  </span>
                ))}
              </div>
            </Block>
            <Block title={t('Integraciones requeridas', 'Required integrations')}>
              <div className="flex flex-wrap gap-1">
                {agent.integrations.map((x) => (
                  <span key={x} className="rounded-md bg-surface-2 px-2 py-0.5 font-mono text-[11.5px] text-fg-muted">
                    {x}
                  </span>
                ))}
              </div>
            </Block>
            <div className="flex gap-6">
              <Block title={t('Complejidad', 'Complexity')}>
                <span className="inline-flex items-center gap-1.5">
                  <LevelBars level={agent.complexity} /> {l(LEVEL3[agent.complexity])}
                </span>
              </Block>
              <Block title={t('Supervisión humana', 'Human oversight')}>
                <span className="inline-flex items-center gap-1.5">
                  <LevelBars level={agent.supervision} /> {l(LEVEL3[agent.supervision])}
                </span>
              </Block>
            </div>
          </div>

          <div className="flex flex-col gap-4 text-[13px]">
            <Block title={t('Nivel de autonomía', 'Autonomy level')}>
              <AutonomyPicker value={autonomy} max={agent.maxAutonomy} onChange={onAutonomy} />
              <p className="mt-2 leading-relaxed">
                <strong className="font-medium">
                  {t('Nivel', 'Level')} {level.level}: {l(level.name)}.
                </strong>{' '}
                <span className="text-fg-muted">{l(level.detail)}</span>
              </p>
              {agent.maxAutonomy < 4 && (
                <p className="mt-1 text-[11.5px] text-fg-subtle">
                  {t(`Autonomía máxima recomendada para este agente: nivel ${agent.maxAutonomy}.`, `Maximum recommended autonomy for this agent: level ${agent.maxAutonomy}.`)}
                </p>
              )}
            </Block>
            <Block title={t('Dependencias', 'Dependencies')}>
              {agent.dependsOn.length === 0 && reqModules.length === 0 ? (
                <p className="text-fg-muted">{t('Ninguna adicional.', 'None beyond the base.')}</p>
              ) : (
                <ul className="flex flex-col gap-1">
                  {agent.dependsOn.map((id) => {
                    const on = !!modules[id];
                    return (
                      <li key={id} className="flex items-center gap-2">
                        {on ? <Check className="size-3.5 text-positive" /> : <X className="size-3.5 text-fg-subtle" />}
                        <span>{l(AGENT_BY_ID[id].name)}</span>
                        <span className="text-[11px] text-fg-subtle">{t('agente', 'agent')}</span>
                      </li>
                    );
                  })}
                  {reqModules.map((m) => (
                    <li key={m.id} className="flex items-center gap-2">
                      {modules[m.id] ? <Check className="size-3.5 text-positive" /> : <X className="size-3.5 text-fg-subtle" />}
                      <span>{l(m.name)}</span>
                      <span className="text-[11px] text-fg-subtle">{t('módulo', 'module')}</span>
                    </li>
                  ))}
                </ul>
              )}
              <p className="mt-1.5 text-[11.5px] text-fg-subtle">{t('Al activarlo se incluyen automáticamente sus requisitos.', 'Turning it on automatically includes its requirements.')}</p>
            </Block>
            <Block title={t('Siempre con autorización humana', 'Always with human authorization')}>
              <ul className="flex flex-col gap-1">
                {agent.guarded.map((g, i) => (
                  <li key={`g${i}`} className="flex items-start gap-2">
                    <Lock className="mt-0.5 size-3.5 shrink-0 text-warning" /> {l(g)}
                  </li>
                ))}
                {ALWAYS_GUARDED.map((g, i) => (
                  <li key={`a${i}`} className="flex items-start gap-2 text-fg-muted">
                    <Lock className="mt-0.5 size-3.5 shrink-0 text-fg-subtle" /> {l(g)}
                  </li>
                ))}
              </ul>
            </Block>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
