import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input, Label } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Segmented } from '@/components/ui/segmented';
import { NumberField } from '@/components/common/NumberField';
import { Note } from '@/components/common/Layout';
import { useI18n } from '@/lib/i18n';
import { useApp } from '@/state/store';

export function SettingsDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const { t } = useI18n();
  const meta = useApp((s) => s.session.meta);
  const ui = useApp((s) => s.ui);
  const mutate = useApp((s) => s.mutate);
  const setUi = useApp((s) => s.setUi);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle>{t('Ajustes de la sesión', 'Session settings')}</DialogTitle>
        <DialogDescription>{t('Moneda, tipo de cambio, versión y guardado.', 'Currency, exchange rate, version and saving.')}</DialogDescription>
        <div className="mt-5 flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <Label>{t('Moneda de visualización', 'Display currency')}</Label>
            <Segmented
              value={meta.currency}
              onChange={(v) => mutate((s) => void (s.meta.currency = v))}
              options={[
                { value: 'MXN', label: 'MXN' },
                { value: 'USD', label: 'USD' },
              ]}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label>{t('Tipo de cambio (MXN por USD)', 'Exchange rate (MXN per USD)')}</Label>
              <NumberField value={meta.fx.rate} kind="number" decimals={4} min={0.0001} onChange={(v) => v && mutate((s) => void (s.meta.fx.rate = v))} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>{t('Fecha del tipo de cambio', 'Exchange-rate date')}</Label>
              <Input type="date" value={meta.fx.date ?? ''} onChange={(e) => mutate((s) => void (s.meta.fx.date = e.target.value || null))} />
            </div>
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <Label>{t('Origen', 'Source')}</Label>
              <Input value={meta.fx.source} onChange={(e) => mutate((s) => void (s.meta.fx.source = e.target.value))} placeholder="Banxico FIX, …" />
            </div>
            <label className="flex items-center gap-2.5 text-sm sm:col-span-2">
              <Switch checked={meta.fx.isReal} onCheckedChange={(v) => mutate((s) => void (s.meta.fx.isReal = v))} />
              {t('Es un valor real (con fecha y origen)', 'It is a real value (with date and source)')}
            </label>
            {!meta.fx.isReal && <Note className="sm:col-span-2">{t('Mientras no se marque como real, se muestra como supuesto editable.', 'Until marked as real it is shown as an editable assumption.')}</Note>}
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>{t('Versión de la propuesta', 'Proposal version')}</Label>
            <Input value={meta.proposalVersion} onChange={(e) => mutate((s) => void (s.meta.proposalVersion = e.target.value))} />
          </div>
          <div className="flex flex-col gap-2">
            <Label>{t('Guardado', 'Saving')}</Label>
            <Segmented
              value={ui.persistence}
              onChange={(v) => setUi({ persistence: v })}
              options={[
                { value: 'ephemeral', label: t('Sin persistencia (reunión)', 'No persistence (meeting)') },
                { value: 'autosave', label: t('Autoguardado local', 'Local autosave') },
              ]}
            />
            <p className="text-[12px] leading-relaxed text-fg-muted">
              {ui.persistence === 'ephemeral'
                ? t('Nada se escribe en el dispositivo. Al cerrar, los datos se pierden salvo que exporte o guarde la sesión.', 'Nothing is written to the device. On close, data is lost unless you export or save the session.')
                : t('La sesión actual se guarda automáticamente en este navegador (sin cifrar). Úselo solo con datos de demostración o no sensibles.', 'The current session is saved automatically in this browser (unencrypted). Use only with demo or non-sensitive data.')}
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function ShortcutsDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const { t } = useI18n();
  const rows: [string, string][] = [
    ['← / →', t('Sección anterior / siguiente', 'Previous / next section')],
    ['Espacio · PgDn', t('Siguiente (modo presentación)', 'Next (presentation mode)')],
    ['Inicio / Fin', t('Primera / última sección', 'First / last section')],
    ['F', t('Pantalla completa', 'Full screen')],
    ['P', t('Cambiar presentación / consultoría', 'Toggle presentation / consulting')],
    ['M', t('Menú de secciones', 'Sections menu')],
    ['D', t('Mostrar / ocultar detalles', 'Show / hide details')],
    ['L', t('Español / English', 'Español / English')],
    ['T', t('Tema claro / oscuro', 'Light / dark theme')],
    ['?', t('Esta ayuda', 'This help')],
  ];
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle>{t('Atajos de teclado', 'Keyboard shortcuts')}</DialogTitle>
        <DialogDescription>{t('En iPad: deslice horizontalmente para cambiar de sección.', 'On iPad: swipe horizontally to change section.')}</DialogDescription>
        <dl className="mt-4 divide-y divide-border rounded-xl hairline">
          {rows.map(([k, v]) => (
            <div key={k} className="flex items-center justify-between px-4 py-2.5 text-sm">
              <dt className="text-fg-muted">{v}</dt>
              <dd>
                <kbd className="rounded-md bg-surface-2 px-2 py-0.5 font-mono text-[12px] hairline">{k}</kbd>
              </dd>
            </div>
          ))}
        </dl>
      </DialogContent>
    </Dialog>
  );
}
