import * as React from 'react';
import {
  Building2, CircleHelp, Copy, FilePlus2, FlaskConical, FolderOpen, GitCompare, Maximize, Menu, Monitor, Moon, MoreHorizontal, Presentation,
  RotateCcw, Save, Settings2, Sun, LayoutDashboard,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dropdown, DropdownContent, DropdownItem, DropdownLabel, DropdownSeparator, DropdownTrigger } from '@/components/ui/dropdown';
import { Segmented } from '@/components/ui/segmented';
import { Tip } from '@/components/ui/tooltip';
import { FIELD_BY_ID } from '@/config/assessment';
import { useI18n } from '@/lib/i18n';
import { cn, uid } from '@/lib/utils';
import { useDerived } from '@/state/hooks';
import { createBlankSession } from '@/state/defaults';
import { useApp } from '@/state/store';
import { clientName } from '@/export/data';
import { ExportMenu } from './ExportMenu';
import { goTo, toggleFullscreen } from './nav';
import { SessionsDialog, type SessionsTab } from './SessionsDialog';
import { SettingsDialog, ShortcutsDialog } from './SettingsDialog';
import { toast } from './toast';

export function Brand({ compact }: { compact?: boolean }) {
  const presenting = useApp((s) => s.ui.mode === 'presentation');
  return (
    <div className="flex items-center gap-2.5">
      <svg viewBox="0 0 32 32" className="size-7 shrink-0" aria-hidden>
        <rect width="32" height="32" rx="8" fill="var(--fg)" />
        <circle cx="16" cy="16" r="4.5" fill="var(--accent)" />
        <g stroke="var(--bg)" strokeOpacity=".75" strokeWidth="1.6" strokeLinecap="round">
          <path d="M16 6v4M16 22v4M6 16h4M22 16h4M9 9l3 3M20 20l3 3M23 9l-3 3M12 20l-3 3" />
        </g>
      </svg>
      {!compact && (
        <div className={cn('whitespace-nowrap leading-tight', presenting ? 'block' : 'hidden xl:block')}>
          <div className="text-[13px] font-semibold tracking-tight">Real Estate Intelligence</div>
          <div className="text-[11px] text-fg-subtle">Interactive Business Proposal</div>
        </div>
      )}
    </div>
  );
}

function CompletenessPill() {
  const { t, l, pct } = useI18n();
  const d = useDerived();
  const c = d.completeness;
  const r = 9;
  const C = 2 * Math.PI * r;
  return (
    <Tip
      content={
        <div className="flex flex-col gap-1">
          <div className="font-medium">
            {t('Información recopilada', 'Information collected')}: {pct(c.pct, 0)}
          </div>
          {c.criticalPending.length > 0 ? (
            <>
              <div className="text-fg-muted">{t('Variables críticas pendientes:', 'Critical variables pending:')}</div>
              <ul className="list-disc pl-4">
                {c.criticalPending.map((f) => (
                  <li key={f.id}>{l(FIELD_BY_ID[f.id].label)}</li>
                ))}
              </ul>
            </>
          ) : (
            <div className="text-fg-muted">{t('Sin variables críticas pendientes.', 'No critical variables pending.')}</div>
          )}
        </div>
      }
      side="bottom"
    >
      <button type="button" onClick={() => goTo('diagnosis')} className="flex items-center gap-2 rounded-full px-2 py-1 text-[12px] text-fg-muted hover:bg-surface-2" aria-label={t('Información recopilada', 'Information collected')}>
        <svg viewBox="0 0 24 24" className="size-5 -rotate-90">
          <circle cx="12" cy="12" r={r} fill="none" stroke="var(--surface-3)" strokeWidth="3" />
          <circle cx="12" cy="12" r={r} fill="none" stroke={c.criticalPending.length ? 'var(--warning)' : 'var(--positive)'} strokeWidth="3" strokeDasharray={`${C * c.pct} ${C}`} strokeLinecap="round" />
        </svg>
        <span className="tabular hidden sm:inline">{pct(c.pct, 0)}</span>
      </button>
    </Tip>
  );
}

export function TopBar({ onMenu }: { onMenu: () => void }) {
  const { t, lang } = useI18n();
  const ui = useApp((s) => s.ui);
  const session = useApp((s) => s.session);
  const dirty = useApp((s) => s.dirty);
  const setUi = useApp((s) => s.setUi);
  const mutate = useApp((s) => s.mutate);
  const [sessions, setSessions] = React.useState<{ open: boolean; tab: SessionsTab }>({ open: false, tab: 'open' });
  const [settings, setSettings] = React.useState(false);
  const [help, setHelp] = React.useState(false);
  const name = clientName(session);
  const pressTimer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  React.useEffect(() => {
    const h = () => setHelp(true);
    window.addEventListener('rei:help', h);
    return () => window.removeEventListener('rei:help', h);
  }, []);

  // Presentation mode: only the logo. Hidden presenter control: long-press the logo (or press P) for consulting mode.
  if (ui.mode === 'presentation') {
    const startPress = () => {
      clearTimeout(pressTimer.current);
      pressTimer.current = setTimeout(() => {
        setUi({ mode: 'consulting' });
        toast(t('Modo consultoría', 'Consulting mode'));
      }, 900);
    };
    const cancelPress = () => clearTimeout(pressTimer.current);
    return (
      <header className="relative z-30 flex h-14 shrink-0 items-center px-4 sm:px-6">
        <div
          className="select-none [-webkit-touch-callout:none]"
          onPointerDown={startPress}
          onPointerUp={cancelPress}
          onPointerLeave={cancelPress}
          onPointerCancel={cancelPress}
          onContextMenu={(e) => e.preventDefault()}
        >
          <Brand />
        </div>
        <ShortcutsDialog open={help} onOpenChange={setHelp} />
      </header>
    );
  }

  return (
    <header className="glass relative z-30 flex h-14 shrink-0 items-center gap-2 border-b border-border px-3 sm:px-4">
      <Button size="icon-sm" variant="ghost" onClick={onMenu} aria-label={t('Menú de secciones', 'Sections menu')} className="md:hidden">
        <Menu />
      </Button>
      <Brand />
      <div className="mx-1 hidden h-5 w-px bg-border sm:block" />
      <button type="button" onClick={() => goTo('diagnosis')} className="min-w-0 max-w-[30vw] truncate rounded-md px-1.5 py-1 text-left text-[13px] font-medium hover:bg-surface-2" title={t('Cliente', 'Client')}>
        {name ?? <span className="text-fg-subtle">{t('Cliente sin nombre', 'Unnamed client')}</span>}
      </button>
      {session.meta.isDemo && (
        <span className="hidden items-center gap-1 rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-medium text-accent md:inline-flex">
          <FlaskConical className="size-3" /> {t('Demostración', 'Demo')}
        </span>
      )}
      <CompletenessPill />

      <div className="ml-auto flex items-center gap-1">
        <Segmented
          size="sm"
          className="hidden md:inline-flex"
          aria-label={t('Modo', 'Mode')}
          value={ui.mode}
          onChange={(v) => setUi({ mode: v })}
          options={[
            { value: 'presentation', label: <><Presentation /> <span className="hidden xl:inline">{t('Presentación', 'Presentation')}</span></>, title: t('Modo presentación', 'Presentation mode') },
            { value: 'consulting', label: <><LayoutDashboard /> <span className="hidden xl:inline">{t('Consultoría', 'Consulting')}</span></>, title: t('Modo consultoría', 'Consulting mode') },
          ]}
        />
        <Tip content={ui.persistence === 'autosave' ? t('Autoguardado local activo', 'Local autosave on') : t('Modo reunión: no se guarda nada en el dispositivo', 'Meeting mode: nothing is stored on the device')} side="bottom">
          <button
            type="button"
            onClick={() => setSettings(true)}
            className="hidden items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-1 text-[11px] text-fg-muted hover:bg-surface-2 xl:inline-flex"
          >
            <span className={cn('size-1.5 rounded-full', ui.persistence === 'autosave' ? 'bg-positive' : dirty ? 'bg-warning' : 'bg-fg-subtle')} />
            {ui.persistence === 'autosave' ? t('Autoguardado', 'Autosave') : t('Sin persistencia', 'Not persisted')}
          </button>
        </Tip>
        <Button size="sm" variant="ghost" className="w-10 px-0 font-mono text-[12px]" onClick={() => setUi({ lang: lang === 'es' ? 'en' : 'es' })} aria-label="Idioma / Language">
          {lang.toUpperCase()}
        </Button>
        <Button size="sm" variant="ghost" className="hidden w-12 px-0 font-mono text-[12px] sm:inline-flex" onClick={() => mutate((s) => void (s.meta.currency = s.meta.currency === 'MXN' ? 'USD' : 'MXN'))} aria-label={t('Moneda', 'Currency')}>
          {session.meta.currency}
        </Button>
        <Button size="icon-sm" variant="ghost" onClick={() => setUi({ theme: ui.theme === 'dark' ? 'light' : 'dark' })} aria-label={t('Tema', 'Theme')}>
          {ui.theme === 'dark' ? <Sun /> : <Moon />}
        </Button>
        <ExportMenu compact />
        <Dropdown>
          <DropdownTrigger asChild>
            <Button size="icon-sm" variant="ghost" aria-label={t('Sesión', 'Session')}>
              <MoreHorizontal />
            </Button>
          </DropdownTrigger>
          <DropdownContent align="end">
            <DropdownLabel>{t('Sesión', 'Session')}</DropdownLabel>
            <DropdownItem
              onSelect={() => {
                if (!dirty || window.confirm(t('¿Iniciar un cliente nuevo? Los cambios no guardados se perderán.', 'Start a new client? Unsaved changes will be lost.'))) {
                  useApp.getState().newSession();
                  goTo('diagnosis');
                }
              }}
            >
              <FilePlus2 /> {t('Nuevo cliente', 'New client')}
            </DropdownItem>
            <DropdownItem
              onSelect={() => {
                if (!dirty || window.confirm(t('¿Reemplazar la sesión por el escenario de demostración?', 'Replace the session with the demo scenario?'))) {
                  useApp.getState().loadDemo('replace');
                  toast(t('Escenario de demostración cargado (valores hipotéticos)', 'Demo scenario loaded (hypothetical values)'));
                }
              }}
            >
              <FlaskConical /> {t('Cargar escenario de demostración', 'Load demo scenario')}
            </DropdownItem>
            <DropdownItem
              onSelect={() => {
                if (!dirty || window.confirm(t('¿Reemplazar la sesión por el cliente de ejemplo?', 'Replace the session with the sample client?'))) {
                  useApp.getState().loadSampleClient();
                  toast(t('Cliente de ejemplo cargado: Tultitlán y Cuautitlán (ficticio)', 'Sample client loaded: Tultitlán and Cuautitlán (fictitious)'));
                }
              }}
            >
              <Building2 /> {t('Cliente de ejemplo (Tultitlán–Cuautitlán)', 'Sample client (Tultitlán–Cuautitlán)')}
            </DropdownItem>
            <DropdownItem onSelect={() => setSessions({ open: true, tab: 'save' })}>
              <Save /> {t('Guardar sesión…', 'Save session…')}
            </DropdownItem>
            <DropdownItem onSelect={() => setSessions({ open: true, tab: 'open' })}>
              <FolderOpen /> {t('Abrir / importar…', 'Open / import…')}
            </DropdownItem>
            <DropdownItem onSelect={() => setSessions({ open: true, tab: 'compare' })}>
              <GitCompare /> {t('Comparar propuestas…', 'Compare proposals…')}
            </DropdownItem>
            <DropdownItem
              onSelect={() => {
                mutate((s) => {
                  s.meta.id = uid('ses');
                  s.meta.label = `${s.meta.label || name || t('Sesión', 'Session')} (${t('copia', 'copy')})`;
                  s.meta.createdAt = new Date().toISOString();
                });
                toast(t('Sesión duplicada: ahora trabaja sobre la copia', 'Session duplicated: you are now editing the copy'));
              }}
            >
              <Copy /> {t('Duplicar sesión', 'Duplicate session')}
            </DropdownItem>
            <DropdownItem
              onSelect={() => {
                if (window.confirm(t('¿Restablecer los supuestos (financieros, embudo, infraestructura, propuesta) a sus valores iniciales? El diagnóstico se conserva.', 'Reset assumptions (financial, funnel, infrastructure, proposal) to defaults? The assessment is kept.'))) {
                  const blank = createBlankSession();
                  mutate((s) => {
                    const keep = s.meta.isDemo;
                    Object.assign(s, { ...blank, meta: s.meta, assessment: s.assessment });
                    if (keep) {
                      s.financial.costSource = 'manual';
                    }
                  });
                  toast(t('Supuestos restablecidos', 'Assumptions reset'));
                }
              }}
            >
              <RotateCcw /> {t('Restablecer supuestos', 'Reset assumptions')}
            </DropdownItem>
            <DropdownSeparator />
            <DropdownItem onSelect={() => setSettings(true)}>
              <Settings2 /> {t('Ajustes (moneda, tipo de cambio, guardado)', 'Settings (currency, FX, saving)')}
            </DropdownItem>
            <DropdownItem onSelect={() => setUi({ mode: 'presentation' })} className="md:hidden">
              <Monitor /> {t('Modo presentación', 'Presentation mode')}
            </DropdownItem>
            <DropdownItem onSelect={() => toggleFullscreen()}>
              <Maximize /> {t('Pantalla completa', 'Full screen')}
            </DropdownItem>
            <DropdownItem onSelect={() => setHelp(true)}>
              <CircleHelp /> {t('Atajos de teclado', 'Keyboard shortcuts')}
            </DropdownItem>
          </DropdownContent>
        </Dropdown>
      </div>
      <SessionsDialog open={sessions.open} tab={sessions.tab} onOpenChange={(v) => setSessions((s) => ({ ...s, open: v }))} />
      <SettingsDialog open={settings} onOpenChange={setSettings} />
      <ShortcutsDialog open={help} onOpenChange={setHelp} />
    </header>
  );
}
