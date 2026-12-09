import * as React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { SECTIONS, SECTION_INDEX } from '@/sections/registry';
import { useApp } from '@/state/store';
import { getDirection, goTo, step, toggleFullscreen, useSectionIndex } from './nav';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';
import { Toaster } from './toast';

function isEditable(el: EventTarget | null) {
  const e = el as HTMLElement | null;
  if (!e) return false;
  return !!e.closest('input, textarea, select, [contenteditable="true"], [role="slider"], [role="combobox"], [role="listbox"], [role="menu"], [role="dialog"]');
}

function useKeyboard(setOverlay: (v: boolean) => void) {
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isEditable(e.target)) return;
      const ui = useApp.getState().ui;
      const presenting = ui.mode === 'presentation';
      switch (e.key) {
        case 'ArrowRight':
        case 'PageDown':
          step(1);
          break;
        case 'ArrowLeft':
        case 'PageUp':
          step(-1);
          break;
        case ' ':
          if (!presenting) return;
          step(e.shiftKey ? -1 : 1);
          break;
        case 'Home':
          goTo(SECTIONS[0].id);
          break;
        case 'End':
          goTo(SECTIONS[SECTIONS.length - 1].id);
          break;
        case 'f':
        case 'F':
          toggleFullscreen();
          break;
        case 'p':
        case 'P':
          useApp.getState().setUi({ mode: presenting ? 'consulting' : 'presentation' });
          break;
        case 'm':
        case 'M':
          if (presenting) setOverlay(true);
          else useApp.getState().setUi({ sidebarOpen: !ui.sidebarOpen });
          break;
        case 'd':
        case 'D':
          useApp.getState().setUi({ showDetails: !ui.showDetails });
          break;
        case 'l':
        case 'L':
          useApp.getState().setUi({ lang: ui.lang === 'es' ? 'en' : 'es' });
          break;
        case 't':
        case 'T':
          useApp.getState().setUi({ theme: ui.theme === 'dark' ? 'light' : 'dark' });
          break;
        case '?':
          window.dispatchEvent(new Event('rei:help'));
          break;
        default:
          return;
      }
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setOverlay]);
}

function useHashSync() {
  const sectionId = useApp((s) => s.ui.sectionId);
  React.useEffect(() => {
    const fromHash = () => {
      const id = decodeURIComponent(location.hash.replace(/^#\/?/, ''));
      if (id && SECTION_INDEX[id] !== undefined && id !== useApp.getState().ui.sectionId) goTo(id);
    };
    fromHash();
    window.addEventListener('hashchange', fromHash);
    return () => window.removeEventListener('hashchange', fromHash);
  }, []);
  React.useEffect(() => {
    const target = `#/${sectionId}`;
    if (location.hash !== target) history.replaceState(null, '', target);
  }, [sectionId]);
}

/** Horizontal swipe (touch / pen) to change section in presentation mode. */
function useSwipe(enabled: boolean) {
  const start = React.useRef<{ x: number; y: number; t: number } | null>(null);
  return {
    onPointerDown: (e: React.PointerEvent) => {
      if (!enabled || e.pointerType === 'mouse') return;
      const target = e.target as HTMLElement;
      if (target.closest('[data-no-swipe], input, textarea, select, button[role="slider"], canvas, .maplibregl-map')) return;
      start.current = { x: e.clientX, y: e.clientY, t: performance.now() };
    },
    onPointerUp: (e: React.PointerEvent) => {
      const s = start.current;
      start.current = null;
      if (!s) return;
      const dx = e.clientX - s.x;
      const dy = e.clientY - s.y;
      if (Math.abs(dx) > 70 && Math.abs(dy) < 60 && performance.now() - s.t < 700) step(dx < 0 ? 1 : -1);
    },
    onPointerCancel: () => (start.current = null),
  };
}

function SectionSkeleton() {
  return (
    <div className="mx-auto w-full max-w-[1280px] animate-pulse px-8 pt-12">
      <div className="h-3 w-24 rounded bg-surface-2" />
      <div className="mt-4 h-10 w-2/3 rounded-lg bg-surface-2" />
      <div className="mt-3 h-4 w-1/2 rounded bg-surface-2" />
      <div className="mt-10 grid grid-cols-3 gap-4">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-40 rounded-2xl bg-surface-2" />
        ))}
      </div>
    </div>
  );
}

class SectionBoundary extends React.Component<{ children: React.ReactNode; resetKey: string }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  componentDidUpdate(prev: { resetKey: string }) {
    if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null });
  }
  render() {
    if (this.state.error)
      return (
        <div className="mx-auto max-w-xl px-8 py-24 text-center">
          <div className="text-lg font-semibold">Esta sección encontró un error / This section hit an error</div>
          <pre className="mt-3 whitespace-pre-wrap text-left text-[12px] text-fg-muted">{this.state.error.message}</pre>
        </div>
      );
    return this.props.children;
  }
}

/** In presentation mode the navigation fades out after a few idle seconds and returns on any movement or touch. */
function useIdle(enabled: boolean, ms = 2800) {
  const [idle, setIdle] = React.useState(false);
  React.useEffect(() => {
    if (!enabled) {
      setIdle(false);
      return;
    }
    let timer: ReturnType<typeof setTimeout>;
    const wake = () => {
      setIdle(false);
      clearTimeout(timer);
      timer = setTimeout(() => setIdle(true), ms);
    };
    wake();
    const evs = ['pointermove', 'pointerdown', 'keydown', 'touchstart', 'wheel'] as const;
    evs.forEach((e) => window.addEventListener(e, wake, { passive: true }));
    return () => {
      clearTimeout(timer);
      evs.forEach((e) => window.removeEventListener(e, wake));
    };
  }, [enabled, ms]);
  return idle;
}

function BottomNav() {
  const { l, t } = useI18n();
  const idx = useSectionIndex();
  const mode = useApp((s) => s.ui.mode);
  const idle = useIdle(mode === 'presentation');
  const prev = SECTIONS[idx - 1];
  const next = SECTIONS[idx + 1];
  return (
    <div className={cn('pointer-events-none fixed inset-x-0 bottom-4 z-20 flex justify-center px-4 transition-opacity duration-500', idle && 'opacity-0')}>
      <div
        data-nav
        className={cn(
          'glass flex items-center gap-1 rounded-2xl border border-border-strong p-1.5 shadow-[0_10px_40px_-10px_rgb(0_0_0/0.5)]',
          idle ? 'pointer-events-none' : 'pointer-events-auto',
        )}
      >
        <button
          type="button"
          onClick={() => step(-1)}
          disabled={!prev}
          className="flex size-10 items-center justify-center rounded-xl text-fg-muted transition-colors hover:bg-surface-2 hover:text-fg disabled:opacity-30"
          aria-label={prev ? `${t('Anterior', 'Previous')}: ${l(prev.short)}` : t('Anterior', 'Previous')}
        >
          <ChevronLeft className="size-5" />
        </button>
        <div className={cn('flex flex-col items-center px-2', mode === 'presentation' ? 'min-w-56' : 'min-w-44')}>
          <div className="flex items-center gap-2 text-[13px] font-medium">
            <span className="tabular text-accent">{String(idx + 1).padStart(2, '0')}</span>
            <span className="max-w-[46vw] truncate">{l(SECTIONS[idx].short)}</span>
            <span className="tabular text-fg-subtle">/ {SECTIONS.length}</span>
          </div>
          <div className="mt-1.5 flex gap-[3px]" aria-hidden>
            {SECTIONS.map((s, i) => (
              <button
                key={s.id}
                type="button"
                tabIndex={-1}
                onClick={() => goTo(s.id)}
                className={cn('h-1 rounded-full transition-all', i === idx ? 'w-5 bg-accent' : i < idx ? 'w-2 bg-fg-muted/60' : 'w-2 bg-surface-3')}
              />
            ))}
          </div>
        </div>
        <button
          type="button"
          onClick={() => step(1)}
          disabled={!next}
          className="flex size-10 items-center justify-center rounded-xl text-fg-muted transition-colors hover:bg-surface-2 hover:text-fg disabled:opacity-30"
          aria-label={next ? `${t('Siguiente', 'Next')}: ${l(next.short)}` : t('Siguiente', 'Next')}
        >
          <ChevronRight className="size-5" />
        </button>
      </div>
    </div>
  );
}

export function Shell() {
  const mode = useApp((s) => s.ui.mode);
  const sectionId = useApp((s) => s.ui.sectionId);
  const [overlay, setOverlay] = React.useState(false);
  const reduce = useReducedMotion();
  const mainRef = React.useRef<HTMLElement>(null);
  const idx = useSectionIndex();
  const def = SECTIONS[idx];
  useKeyboard(setOverlay);
  useHashSync();
  const swipe = useSwipe(true);

  React.useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 });
  }, [sectionId]);

  React.useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      const st = useApp.getState();
      if (st.ui.persistence === 'ephemeral' && st.dirty) {
        e.preventDefault();
      }
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, []);

  const dir = getDirection();
  const C = def.Component;
  return (
    <div data-mode={mode} className="flex h-dvh w-full overflow-hidden bg-bg text-fg">
      {mode === 'consulting' && (
        <aside className="hidden shrink-0 md:block">
          <Sidebar />
        </aside>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar onMenu={() => setOverlay(true)} />
        <div className="relative h-[2px] w-full bg-transparent">
          <motion.div className="absolute inset-y-0 left-0 bg-accent" animate={{ width: `${((idx + 1) / SECTIONS.length) * 100}%` }} transition={{ duration: reduce ? 0 : 0.4 }} />
        </div>
        <main ref={mainRef} id="main" className="relative flex-1 overflow-y-auto overflow-x-hidden scrollbar-thin" {...swipe}>
          <AnimatePresence mode="wait" initial={false} custom={dir}>
            <motion.div
              key={sectionId}
              custom={dir}
              initial={reduce ? { opacity: 0 } : { opacity: 0, x: dir * 36 }}
              animate={{ opacity: 1, x: 0 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, x: dir * -36 }}
              transition={{ duration: reduce ? 0.12 : 0.32, ease: [0.22, 1, 0.36, 1] }}
              className="min-h-full"
              data-section={sectionId}
            >
              <SectionBoundary resetKey={sectionId}>
                <React.Suspense fallback={<SectionSkeleton />}>
                  <C />
                </React.Suspense>
              </SectionBoundary>
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
      <BottomNav />
      <AnimatePresence>
        {overlay && (
          <>
            <motion.div className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOverlay(false)} />
            <motion.div
              className="fixed inset-y-0 left-0 z-50"
              initial={reduce ? { opacity: 0 } : { x: -300 }}
              animate={reduce ? { opacity: 1 } : { x: 0 }}
              exit={reduce ? { opacity: 0 } : { x: -300 }}
              transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            >
              <Sidebar overlay onNavigate={() => setOverlay(false)} />
            </motion.div>
          </>
        )}
      </AnimatePresence>
      <Toaster />
    </div>
  );
}
