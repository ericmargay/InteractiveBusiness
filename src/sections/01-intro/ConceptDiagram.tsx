// Animated concept: ten information sources that, in a traditional operation, live apart
// (manual hops, dashed links) and, in a connected operation, feed one AI core.
import * as React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Building2, Calendar, Database, FileText, Globe, Mail, MessageCircle, Sparkles, Users } from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { FacebookGlyph, InstagramGlyph } from './glyphs';

export type DiagramState = 'before' | 'after';

interface Source {
  id: string;
  es: string;
  en: string;
  Icon: React.ComponentType<{ className?: string }>;
}

const SOURCES: Source[] = [
  { id: 'whatsapp', es: 'WhatsApp', en: 'WhatsApp', Icon: MessageCircle },
  { id: 'web', es: 'Sitio web', en: 'Website', Icon: Globe },
  { id: 'facebook', es: 'Facebook', en: 'Facebook', Icon: FacebookGlyph },
  { id: 'instagram', es: 'Instagram', en: 'Instagram', Icon: InstagramGlyph },
  { id: 'email', es: 'Correo', en: 'Email', Icon: Mail },
  { id: 'crm', es: 'CRM', en: 'CRM', Icon: Users },
  { id: 'inventory', es: 'Inventario', en: 'Inventory', Icon: Building2 },
  { id: 'calendar', es: 'Calendarios', en: 'Calendars', Icon: Calendar },
  { id: 'docs', es: 'Documentos', en: 'Documents', Icon: FileText },
  { id: 'db', es: 'Bases de datos', en: 'Databases', Icon: Database },
];

const R = 38;
const ring = SOURCES.map((_, i) => {
  const a = (-90 + i * 36) * (Math.PI / 180);
  return { x: 50 + R * Math.cos(a), y: 50 + R * Math.sin(a) };
});
// Scattered, "fragmented" positions for the traditional operation.
const scattered = [
  { x: 16, y: 14 },
  { x: 46, y: 9 },
  { x: 81, y: 15 },
  { x: 91, y: 44 },
  { x: 76, y: 70 },
  { x: 52, y: 90 },
  { x: 22, y: 84 },
  { x: 9, y: 56 },
  { x: 27, y: 33 },
  { x: 72, y: 33 },
];
// Manual hops between silos (copy/paste, spreadsheets, calls).
const MANUAL_LINKS: [number, number][] = [
  [0, 4],
  [5, 8],
  [6, 7],
  [1, 2],
  [3, 9],
];

function curve(x: number, y: number) {
  const mx = (x + 50) / 2;
  const my = (y + 50) / 2;
  const dx = 50 - x;
  const dy = 50 - y;
  const k = 0.16;
  return `M ${x.toFixed(2)} ${y.toFixed(2)} Q ${(mx - dy * k).toFixed(2)} ${(my + dx * k).toFixed(2)} 50 50`;
}

/** SMIL particle along a path; hidden until its first begin so it never sits at the SVG origin. */
function Particle({ d, r, color, dur, begin, opacity = 1, reverse }: { d: string; r: number; color: string; dur: number; begin: number; opacity?: number; reverse?: boolean }) {
  return (
    <circle r={r} fill={color} opacity={0}>
      <set attributeName="opacity" to={String(opacity)} begin={`${begin}s`} />
      <animateMotion dur={`${dur}s`} begin={`${begin}s`} repeatCount="indefinite" path={d} {...(reverse ? { keyPoints: '1;0', keyTimes: '0;1', calcMode: 'linear' } : {})} />
    </circle>
  );
}

export function ConceptDiagram({ state, className }: { state: DiagramState; className?: string }) {
  const { lang, t } = useI18n();
  const reduce = useReducedMotion();
  const connected = state === 'after';
  const pos = connected ? ring : scattered;
  const ease = [0.22, 1, 0.36, 1] as const;

  return (
    <div className={cn('relative aspect-square w-full select-none', className)} aria-hidden>
      {/* soft glow behind the core */}
      <motion.div
        className="pointer-events-none absolute left-1/2 top-1/2 size-[70%] -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{ background: 'radial-gradient(circle, var(--glow) 0%, transparent 62%)' }}
        animate={{ opacity: connected ? 1 : 0.15, scale: connected ? 1 : 0.7 }}
        transition={{ duration: 1.2, ease }}
      />
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full overflow-visible">
        {/* faint orbit */}
        <motion.circle cx="50" cy="50" r={R} fill="none" stroke="var(--border)" strokeWidth="1" vectorEffect="non-scaling-stroke" strokeDasharray="2 4" animate={{ opacity: connected ? 1 : 0 }} transition={{ duration: 0.8 }} />
        {/* traditional: manual, dashed hops between silos */}
        {MANUAL_LINKS.map(([a, b], i) => (
          <motion.line
            key={`m-${i}`}
            x1={scattered[a].x}
            y1={scattered[a].y}
            x2={scattered[b].x}
            y2={scattered[b].y}
            stroke="var(--fg-subtle)"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
            strokeDasharray="3 5"
            initial={false}
            animate={{ opacity: connected ? 0 : 0.55 }}
            transition={{ duration: 0.6 }}
          />
        ))}
        {/* connected: curved links into the core */}
        {ring.map((p, i) => (
          <motion.path
            key={`c-${i}`}
            d={curve(p.x, p.y)}
            fill="none"
            stroke="var(--accent)"
            strokeOpacity={0.45}
            strokeWidth="1.2"
            vectorEffect="non-scaling-stroke"
            initial={false}
            animate={{ pathLength: connected ? 1 : 0, opacity: connected ? 1 : 0 }}
            transition={{ duration: reduce ? 0 : 0.9, delay: reduce ? 0 : connected ? 0.5 + i * 0.05 : 0, ease }}
          />
        ))}
        {/* particles: requests flowing in (accent) and answers flowing out (positive) */}
        {connected &&
          !reduce &&
          ring.map((p, i) => {
            const d = curve(p.x, p.y);
            return (
              <g key={`p-${i}`}>
                <Particle d={d} r={0.9} color="var(--accent)" dur={2.4 + (i % 3) * 0.35} begin={1.2 + i * 0.23} />
                <Particle d={d} r={0.6} color="var(--accent)" opacity={0.6} dur={2.4 + (i % 3) * 0.35} begin={2.4 + i * 0.23} />
                {i % 2 === 0 && <Particle d={d} r={0.7} color="var(--positive)" dur={3.1} begin={1.8 + i * 0.31} reverse />}
              </g>
            );
          })}
      </svg>

      {/* core */}
      <motion.div
        className="absolute left-1/2 top-1/2 flex size-[26%] -translate-x-1/2 -translate-y-1/2 items-center justify-center"
        animate={{ opacity: connected ? 1 : 0.35, scale: connected ? 1 : 0.78 }}
        transition={{ duration: 0.9, ease }}
      >
        {connected &&
          !reduce &&
          [0, 1].map((k) => (
            <motion.span
              key={k}
              className="absolute inset-0 rounded-full border border-accent/40"
              initial={{ scale: 0.8, opacity: 0.7 }}
              animate={{ scale: 1.55, opacity: 0 }}
              transition={{ duration: 2.6, repeat: Infinity, delay: k * 1.3, ease: 'easeOut' }}
            />
          ))}
        <div
          className={cn(
            'relative flex size-full flex-col items-center justify-center rounded-full border text-center transition-colors duration-700',
            connected ? 'border-accent/50 glow-accent' : 'border-dashed border-border-strong',
          )}
          style={{ background: connected ? 'radial-gradient(circle at 35% 30%, color-mix(in oklab, var(--accent) 38%, var(--surface)) 0%, var(--surface) 72%)' : 'var(--surface)' }}
        >
          <Sparkles className={cn('size-[26%] transition-colors duration-700', connected ? 'text-accent' : 'text-fg-subtle')} strokeWidth={1.6} />
          <span className="mt-1 px-2 text-[clamp(9px,1.1vw,12px)] font-semibold leading-tight tracking-tight">
            {connected ? t('Núcleo de IA', 'AI core') : t('Sin núcleo común', 'No shared core')}
          </span>
          <span className="px-3 text-[clamp(8px,0.85vw,10px)] leading-tight text-fg-subtle">
            {connected ? t('Orquestador multiagente', 'Multi-agent orchestrator') : t('Datos aislados', 'Isolated data')}
          </span>
        </div>
      </motion.div>

      {/* sources */}
      {SOURCES.map((s, i) => (
        <motion.div
          key={s.id}
          className="absolute flex w-[19%] -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1.5"
          initial={false}
          animate={{ left: `${pos[i].x}%`, top: `${pos[i].y}%`, rotate: connected ? 0 : ((i * 37) % 11) - 5 }}
          transition={{ duration: reduce ? 0 : 1.1, delay: reduce ? 0 : connected ? i * 0.03 : 0, ease }}
        >
          <div
            className={cn(
              'flex size-[clamp(30px,3.4vw,44px)] items-center justify-center rounded-[30%] border transition-all duration-700',
              connected ? 'border-border-strong bg-surface-2 text-fg shadow-[0_6px_24px_-8px_var(--glow)]' : 'border-dashed border-border-strong bg-surface text-fg-muted',
            )}
          >
            <s.Icon className="size-[46%]" />
          </div>
          <span className={cn('whitespace-nowrap text-[clamp(9px,0.95vw,12px)] font-medium transition-colors duration-700', connected ? 'text-fg' : 'text-fg-subtle')}>{lang === 'es' ? s.es : s.en}</span>
        </motion.div>
      ))}
    </div>
  );
}
