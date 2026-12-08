import { motion } from 'motion/react';
import { PanelLeftClose, PanelLeft } from 'lucide-react';
import { Icon } from '@/components/common/Icon';
import { Tip } from '@/components/ui/tooltip';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { SECTIONS } from '@/sections/registry';
import { useApp } from '@/state/store';
import { goTo, useSectionIndex } from './nav';

/** Collapsible section menu. Docked in consulting mode, overlay in presentation mode. */
export function Sidebar({ overlay = false, onNavigate }: { overlay?: boolean; onNavigate?: () => void }) {
  const { l, t } = useI18n();
  const open = useApp((s) => s.ui.sidebarOpen);
  const setUi = useApp((s) => s.setUi);
  const idx = useSectionIndex();
  const expanded = overlay || open;

  return (
    <nav
      aria-label={t('Secciones', 'Sections')}
      className={cn('flex h-full flex-col border-r border-border bg-bg-elevated', overlay ? 'w-72' : expanded ? 'w-64' : 'w-[60px]', 'transition-[width] duration-300')}
    >
      <div className={cn('flex h-14 shrink-0 items-center border-b border-border px-3', expanded ? 'justify-between' : 'justify-center')}>
        {expanded && <span className="px-1 text-[11px] font-medium uppercase tracking-[0.14em] text-fg-subtle">{t('Secciones', 'Sections')}</span>}
        {!overlay && (
          <button
            type="button"
            onClick={() => setUi({ sidebarOpen: !open })}
            className="rounded-md p-1.5 text-fg-muted hover:bg-surface-2 hover:text-fg"
            aria-label={open ? t('Contraer menú', 'Collapse menu') : t('Expandir menú', 'Expand menu')}
          >
            {open ? <PanelLeftClose className="size-4" /> : <PanelLeft className="size-4" />}
          </button>
        )}
      </div>
      <ol className="flex-1 overflow-y-auto px-2 py-2 scrollbar-thin">
        {SECTIONS.map((s, i) => {
          const active = i === idx;
          const done = i < idx;
          const item = (
            <button
              type="button"
              onClick={() => {
                goTo(s.id);
                onNavigate?.();
              }}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'group relative flex w-full items-center gap-3 rounded-lg py-2 text-left text-[13px] transition-colors',
                expanded ? 'px-2.5' : 'justify-center px-0',
                active ? 'bg-surface-2 text-fg' : 'text-fg-muted hover:bg-surface-2/60 hover:text-fg',
              )}
            >
              {active && <motion.span layoutId="nav-active" className="absolute inset-y-1.5 left-0 w-[3px] rounded-full bg-accent" />}
              <Icon name={s.icon} className={cn('size-4 shrink-0', active ? 'text-accent' : done ? 'text-fg-muted' : 'text-fg-subtle')} />
              {expanded && (
                <>
                  <span className="min-w-0 flex-1 truncate">{l(s.short)}</span>
                  <span className="tabular text-[11px] text-fg-subtle">{String(s.n).padStart(2, '0')}</span>
                </>
              )}
            </button>
          );
          return <li key={s.id}>{expanded ? item : <Tip content={`${s.n}. ${l(s.title)}`} side="right">{item}</Tip>}</li>;
        })}
      </ol>
    </nav>
  );
}
