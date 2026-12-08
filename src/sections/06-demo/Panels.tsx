import * as React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { BadgeCheck, Ban, CircleAlert, Hand, Lock, ScrollText, UserRound, Wrench, Database, MessageSquare } from 'lucide-react';
import { Icon } from '@/components/common/Icon';
import { AGENT_BY_ID } from '@/config/agents';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { AMENITY_LABEL, TYPE_LABEL, ZONES, type Property } from './inventory';
import { CRM_FIELDS, clock, type Actor, type Badge, type CrmSnapshot, type Step } from './script';

export const ADVISOR_NAME = 'Carla M.';

function useAutoScroll(dep: unknown) {
  const ref = React.useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  React.useEffect(() => {
    const el = ref.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: reduce ? 'auto' : 'smooth' });
  }, [dep, reduce]);
  return ref;
}

export function PanelFrame({ icon, title, subtitle, children, className, right }: { icon: React.ReactNode; title: React.ReactNode; subtitle?: React.ReactNode; children: React.ReactNode; className?: string; right?: React.ReactNode }) {
  return (
    <section className={cn('flex h-[560px] min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-surface', className)}>
      <header className="flex h-14 shrink-0 items-center gap-2.5 border-b border-border px-4">
        <div className="flex size-8 items-center justify-center rounded-lg bg-surface-2 text-fg-muted">{icon}</div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[13.5px] font-semibold">{title}</div>
          {subtitle && <div className="truncate text-[11px] text-fg-subtle">{subtitle}</div>}
        </div>
        {right}
      </header>
      {children}
    </section>
  );
}

export function actorName(a: Actor, l: (x: { es: string; en: string }) => string, t: (es: string, en: string) => string) {
  if (a === 'human') return `${ADVISOR_NAME} · ${t('asesora', 'advisor')}`;
  if (a === 'system') return t('Sistema', 'System');
  return l(AGENT_BY_ID[a].name);
}

function ActorAvatar({ actor, size = 'md' }: { actor: Actor; size?: 'sm' | 'md' }) {
  const cls = size === 'sm' ? 'size-6 rounded-md [&_svg]:size-3.5' : 'size-8 rounded-lg [&_svg]:size-4';
  if (actor === 'human')
    return (
      <div className={cn('flex shrink-0 items-center justify-center bg-warning-soft text-warning', cls)}>
        <UserRound />
      </div>
    );
  if (actor === 'system')
    return (
      <div className={cn('flex shrink-0 items-center justify-center bg-surface-3 text-fg-muted', cls)}>
        <ScrollText />
      </div>
    );
  return (
    <div className={cn('flex shrink-0 items-center justify-center bg-accent-soft text-accent', cls)}>
      <Icon name={AGENT_BY_ID[actor].icon} />
    </div>
  );
}

function Typing({ align = 'right' }: { align?: 'left' | 'right' }) {
  return (
    <div className={cn('flex', align === 'right' ? 'justify-end' : 'justify-start')}>
      <div className="flex items-center gap-1 rounded-2xl bg-surface-2 px-3 py-2.5 hairline" aria-label="…">
        {[0, 1, 2].map((i) => (
          <motion.span key={i} className="size-1.5 rounded-full bg-fg-muted" animate={{ opacity: [0.25, 1, 0.25] }} transition={{ duration: 1, repeat: Infinity, delay: i * 0.18 }} />
        ))}
      </div>
    </div>
  );
}

function PropertyCard({ p }: { p: Property }) {
  const { l, money, t } = useI18n();
  return (
    <div className="w-[200px] shrink-0 overflow-hidden rounded-xl border border-border bg-surface">
      <div
        className="relative h-[78px]"
        style={{ background: `linear-gradient(135deg, hsl(${p.hue} 45% 42%), hsl(${(p.hue + 40) % 360} 50% 26%))` }}
        aria-hidden
      >
        <svg viewBox="0 0 200 78" className="absolute inset-0 h-full w-full opacity-35">
          {p.type === 'house' ? (
            <path d="M70 62 V38 L100 18 L130 38 V62 Z M92 62 V48 H108 V62" fill="none" stroke="white" strokeWidth="2" />
          ) : (
            <path d="M76 66 V16 H124 V66 M86 26 H94 M106 26 H114 M86 38 H94 M106 38 H114 M86 50 H94 M106 50 H114" fill="none" stroke="white" strokeWidth="2" />
          )}
        </svg>
        <span className="absolute left-2 top-2 rounded-md bg-black/45 px-1.5 py-0.5 font-mono text-[10px] text-white">{p.id}</span>
        <span className="absolute right-2 top-2 rounded-md bg-black/45 px-1.5 py-0.5 text-[10px] text-white">{t('sintético', 'synthetic')}</span>
      </div>
      <div className="p-2.5">
        <div className="tabular text-[13px] font-semibold">{money(p.price)}</div>
        <div className="text-[11.5px] text-fg-muted">
          {l(TYPE_LABEL[p.type])} · {l(ZONES[p.zone])}
        </div>
        <div className="tabular mt-1 text-[11px] text-fg-subtle">
          {p.m2} m² · {p.bedrooms} {t('rec.', 'bd')} · {p.bathrooms} {t('baños', 'ba')} · {p.parking} {t('est.', 'pk')}
          {p.pets ? ` · ${t('mascotas', 'pets')}` : ''}
        </div>
        {p.amenities.length > 0 && <div className="mt-1 truncate text-[10.5px] text-fg-subtle">{p.amenities.map((a) => l(AMENITY_LABEL[a])).join(' · ')}</div>}
      </div>
    </div>
  );
}

function DayDivider({ text }: { text: string }) {
  return (
    <div className="my-1 flex items-center gap-2 text-[10.5px] font-medium uppercase tracking-wider text-fg-subtle">
      <span className="h-px flex-1 bg-border" />
      {text}
      <span className="h-px flex-1 bg-border" />
    </div>
  );
}

const enter = { initial: { opacity: 0, y: 8, scale: 0.98 }, animate: { opacity: 1, y: 0, scale: 1 }, transition: { duration: 0.25, ease: [0.22, 1, 0.36, 1] as const } };

export function ChatPanel({ steps, pos, next, playing }: { steps: Step[]; pos: number; next: Step | null; playing: boolean }) {
  const { t, l } = useI18n();
  const visible = steps.slice(0, pos).filter((s) => s.kind === 'in' || s.kind === 'out' || s.kind === 'day');
  const typingOut = playing && next?.kind === 'out';
  const typingIn = playing && next?.kind === 'in';
  const ref = useAutoScroll(`${visible.length}-${typingOut}-${typingIn}`);
  return (
    <PanelFrame
      icon={<MessageSquare className="size-4" />}
      title={t('Ana R. · WhatsApp (simulado)', 'Ana R. · WhatsApp (simulated)')}
      subtitle={t('Conversación con el prospecto', 'Conversation with the lead')}
    >
      <div ref={ref} className="flex-1 space-y-2.5 overflow-y-auto bg-bg/40 px-3 py-3 scrollbar-thin" data-no-swipe>
        {visible.length === 0 && !typingIn && <div className="pt-24 text-center text-[12.5px] text-fg-subtle">{t('Presione reproducir para iniciar la simulación.', 'Press play to start the simulation.')}</div>}
        <AnimatePresence initial={false}>
          {visible.map((s) => {
            if (s.kind === 'day') return <motion.div key={s.id} {...enter}><DayDivider text={l(s.text)} /></motion.div>;
            if (s.kind === 'in')
              return (
                <motion.div key={s.id} {...enter} className="flex justify-start">
                  <div className="max-w-[85%] rounded-2xl rounded-bl-md bg-surface-2 px-3 py-2 text-[13px] leading-relaxed hairline">
                    <div className="whitespace-pre-line">{l(s.text)}</div>
                    <div className="tabular mt-0.5 text-right text-[10px] text-fg-subtle">{clock(s.minute)}</div>
                  </div>
                </motion.div>
              );
            if (s.kind === 'out')
              return (
                <motion.div key={s.id} {...enter} className="flex flex-col items-end gap-1.5">
                  <span className="text-[10.5px] text-fg-subtle">
                    {s.actor === 'human' ? `${ADVISOR_NAME} · ${t('asesora', 'advisor')}` : `${t('Asistente virtual', 'Virtual assistant')} · ${actorName(s.actor, l, t)}`}
                  </span>
                  <div className={cn('max-w-[88%] rounded-2xl rounded-br-md px-3 py-2 text-[13px] leading-relaxed', s.actor === 'human' ? 'bg-warning-soft' : 'bg-accent-soft')}>
                    <div className="whitespace-pre-line">{l(s.text)}</div>
                    <div className="tabular mt-0.5 text-right text-[10px] text-fg-subtle">{clock(s.minute)}</div>
                  </div>
                  {s.cards && s.cards.length > 0 && (
                    <div className="flex max-w-full gap-2 overflow-x-auto pb-1 scrollbar-thin">
                      {s.cards.map((p) => (
                        <PropertyCard key={p.id} p={p} />
                      ))}
                    </div>
                  )}
                </motion.div>
              );
            return null;
          })}
        </AnimatePresence>
        {typingIn && <Typing align="left" />}
        {typingOut && <Typing align="right" />}
      </div>
    </PanelFrame>
  );
}

const BADGE: Record<Badge, { icon: React.ReactNode; es: string; en: string; cls: string }> = {
  auth: { icon: <Lock />, es: 'Requiere aprobación', en: 'Needs approval', cls: 'bg-warning-soft text-warning' },
  approved: { icon: <BadgeCheck />, es: 'Aprobado por una persona', en: 'Approved by a person', cls: 'bg-positive-soft text-positive' },
  escalation: { icon: <CircleAlert />, es: 'Escalado a humano', en: 'Escalated to a human', cls: 'bg-negative-soft text-negative' },
  handoff: { icon: <Hand />, es: 'Traspaso al asesor', en: 'Advisor handoff', cls: 'bg-accent-soft text-accent' },
  policy: { icon: <ScrollText />, es: 'Política aplicada', en: 'Policy applied', cls: 'bg-surface-3 text-fg-muted' },
  skipped: { icon: <Ban />, es: 'No incluido en la configuración', en: 'Not in configuration', cls: 'bg-surface-3 text-fg-muted' },
};

export function AgentPanel({ steps, pos, next, playing }: { steps: Step[]; pos: number; next: Step | null; playing: boolean }) {
  const { t, l } = useI18n();
  const visible = steps.slice(0, pos).filter((s) => s.kind === 'agent' || s.kind === 'day');
  const working = playing && next?.kind === 'agent' ? next : null;
  const ref = useAutoScroll(`${visible.length}-${!!working}`);
  return (
    <PanelFrame icon={<Wrench className="size-4" />} title={t('Actividad interna de los agentes', 'Internal agent activity')} subtitle={t('Quién actúa, con qué herramienta y por qué', 'Who acts, with which tool and why')}>
      <div ref={ref} className="flex-1 space-y-2 overflow-y-auto px-3 py-3 scrollbar-thin" data-no-swipe>
        {visible.length === 0 && !working && <div className="pt-24 text-center text-[12.5px] text-fg-subtle">{t('Sin actividad todavía.', 'No activity yet.')}</div>}
        <AnimatePresence initial={false}>
          {visible.map((s) => {
            if (s.kind === 'day') return <motion.div key={s.id} {...enter}><DayDivider text={l(s.text)} /></motion.div>;
            if (s.kind !== 'agent') return null;
            const b = s.badge ? BADGE[s.badge] : null;
            return (
              <motion.div key={s.id} {...enter} className={cn('flex gap-2.5 rounded-xl p-2.5', s.badge === 'skipped' ? 'opacity-70' : 'bg-surface-2/60')}>
                <ActorAvatar actor={s.actor} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-[12.5px] font-semibold">{actorName(s.actor, l, t)}</span>
                    <span className="tabular ml-auto shrink-0 text-[10.5px] text-fg-subtle">{clock(s.minute)}</span>
                  </div>
                  <p className="mt-0.5 text-[12.5px] leading-relaxed text-fg-muted">{l(s.text)}</p>
                  {(s.tools?.length || b) && (
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {s.tools?.map((tool) => (
                        <span key={tool} className="rounded-md bg-surface-3 px-1.5 py-0.5 font-mono text-[10.5px] text-fg-muted">
                          {tool}
                        </span>
                      ))}
                      {b && (
                        <span className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-medium [&_svg]:size-3', b.cls)}>
                          {b.icon}
                          {t(b.es, b.en)}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
        {working && working.kind === 'agent' && (
          <div className="flex items-center gap-2.5 rounded-xl border border-dashed border-border p-2.5 text-[12px] text-fg-subtle">
            <ActorAvatar actor={working.actor} size="sm" />
            <motion.span animate={{ opacity: [0.4, 1, 0.4] }} transition={{ duration: 1.2, repeat: Infinity }}>
              {actorName(working.actor, l, t)} · {t('procesando…', 'working…')}
            </motion.span>
          </div>
        )}
      </div>
    </PanelFrame>
  );
}

export function CrmPanel({ snap, total, className }: { snap: CrmSnapshot; total: number; className?: string }) {
  const { t, l } = useI18n();
  const ref = useAutoScroll(snap.timeline.length);
  const fields = CRM_FIELDS.filter((f) => snap.values[f.id]);
  return (
    <PanelFrame
      className={className}
      icon={<Database className="size-4" />}
      title={t('Registro en el CRM (simulado)', 'CRM record (simulated)')}
      subtitle={t('Cambios que haría la integración', 'Changes the integration would make')}
      right={
        <span className="tabular rounded-full bg-surface-2 px-2 py-0.5 text-[11px] text-fg-muted hairline">
          {snap.timeline.length}/{total} {t('actualizaciones', 'updates')}
        </span>
      }
    >
      <div ref={ref} className="flex-1 overflow-y-auto px-3 py-3 scrollbar-thin" data-no-swipe>
        {fields.length === 0 ? (
          <div className="pt-24 text-center text-[12.5px] text-fg-subtle">{t('El registro aparecerá con el primer mensaje.', 'The record appears with the first message.')}</div>
        ) : (
          <dl className="divide-y divide-border overflow-hidden rounded-xl hairline">
            {fields.map((f) => {
              const changed = snap.changed.has(f.id);
              const prev = changed ? snap.previous[f.id] : undefined;
              return (
                <motion.div
                  key={f.id}
                  layout
                  className="grid grid-cols-[112px_1fr] gap-2 px-3 py-2 text-[12.5px]"
                  animate={{ backgroundColor: changed ? 'var(--accent-soft)' : 'rgba(0,0,0,0)' }}
                  transition={{ duration: 0.5 }}
                >
                  <dt className="text-fg-subtle">{l(f.label)}</dt>
                  <dd className="min-w-0 break-words text-fg">
                    {prev && <span className="mr-1.5 text-fg-subtle line-through">{l(prev)}</span>}
                    {l(snap.values[f.id]!)}
                  </dd>
                </motion.div>
              );
            })}
          </dl>
        )}
        {snap.timeline.length > 0 && (
          <div className="mt-3">
            <div className="mb-1.5 text-[10.5px] font-medium uppercase tracking-wider text-fg-subtle">{t('Historial de cambios', 'Change history')}</div>
            <ol className="space-y-1">
              {snap.timeline.map((e, i) => (
                <li key={e.stepId} className="flex gap-2 text-[11.5px] text-fg-muted">
                  <span className="tabular shrink-0 text-fg-subtle">
                    {e.day > 0 ? `+${e.day}d ` : ''}
                    {clock(e.minute)}
                  </span>
                  <span className="truncate">
                    {i === 0 && e.changes.length > 3 ? t('Registro creado / encontrado', 'Record created / found') : e.changes.map((c) => l(CRM_FIELDS.find((f) => f.id === c.field)!.label)).join(', ')}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>
    </PanelFrame>
  );
}
