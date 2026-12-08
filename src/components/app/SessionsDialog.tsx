import * as React from 'react';
import { Copy, FolderOpen, Lock, Save, Trash2, Upload, GitCompare } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input, Label } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Note } from '@/components/common/Layout';
import { TIER_BY_ID } from '@/config/modules';
import { realDataShare } from '@/engine/assessment';
import { useI18n } from '@/lib/i18n';
import { uid } from '@/lib/utils';
import { deriveCached } from '@/state/hooks';
import type { Session } from '@/state/schema';
import { deleteSession, listSessions, openSession, parseSession, saveSession, type SavedSessionMeta } from '@/state/storage';
import { useApp } from '@/state/store';
import { clientName } from '@/export/data';
import { toast } from './toast';

export type SessionsTab = 'save' | 'open' | 'compare';

export function SessionsDialog({ open, onOpenChange, tab = 'open' }: { open: boolean; onOpenChange: (v: boolean) => void; tab?: SessionsTab }) {
  const { t } = useI18n();
  const [current, setCurrent] = React.useState<SessionsTab>(tab);
  const [list, setList] = React.useState<SavedSessionMeta[]>([]);
  React.useEffect(() => {
    if (open) {
      setCurrent(tab);
      setList(listSessions());
    }
  }, [open, tab]);
  const refresh = () => setList(listSessions());

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent wide>
        <DialogTitle>{t('Sesiones y propuestas', 'Sessions and proposals')}</DialogTitle>
        <DialogDescription>
          {t('Se guardan solo en este dispositivo. No almacene datos personales de prospectos reales.', 'Stored only on this device. Do not store personal data of real leads.')}
        </DialogDescription>
        <Tabs value={current} onValueChange={(v) => setCurrent(v as SessionsTab)} className="mt-5">
          <TabsList>
            <TabsTrigger value="save">
              <Save /> {t('Guardar', 'Save')}
            </TabsTrigger>
            <TabsTrigger value="open">
              <FolderOpen /> {t('Abrir', 'Open')}
            </TabsTrigger>
            <TabsTrigger value="compare">
              <GitCompare /> {t('Comparar', 'Compare')}
            </TabsTrigger>
          </TabsList>
          <TabsContent value="save">
            <SaveTab
              onSaved={() => {
                refresh();
                setCurrent('open');
              }}
            />
          </TabsContent>
          <TabsContent value="open">
            <OpenTab list={list} onChange={refresh} onOpened={() => onOpenChange(false)} />
          </TabsContent>
          <TabsContent value="compare">
            <CompareTab list={list} />
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}

function SaveTab({ onSaved }: { onSaved: () => void }) {
  const { t } = useI18n();
  const session = useApp((s) => s.session);
  const mutate = useApp((s) => s.mutate);
  const markSaved = useApp((s) => s.markSaved);
  const hasClientData = realDataShare(session.assessment) > 0;
  const [consent, setConsent] = React.useState(false);
  const [encrypt, setEncrypt] = React.useState(hasClientData);
  const [pass, setPass] = React.useState('');
  const [pass2, setPass2] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const needConsent = hasClientData;
  const passOk = !encrypt || (pass.length >= 8 && pass === pass2);
  const canSave = (!needConsent || consent) && passOk && !busy;

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label>{t('Nombre de la sesión', 'Session name')}</Label>
          <Input value={session.meta.label} onChange={(e) => mutate((s) => void (s.meta.label = e.target.value))} placeholder={clientName(session) ?? t('Reunión', 'Meeting')} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>{t('Versión de la propuesta', 'Proposal version')}</Label>
          <Input value={session.meta.proposalVersion} onChange={(e) => mutate((s) => void (s.meta.proposalVersion = e.target.value))} />
        </div>
      </div>
      {needConsent && (
        <Note tone="warning">
          {t(
            'Esta sesión contiene información proporcionada por el cliente (confirmada o estimada). Guárdela solo con autorización y, de preferencia, cifrada.',
            'This session contains client-provided information (confirmed or estimated). Save it only with authorization and preferably encrypted.',
          )}
        </Note>
      )}
      {needConsent && (
        <label className="flex items-start gap-2.5 text-sm">
          <Checkbox checked={consent} onCheckedChange={(v) => setConsent(v === true)} className="mt-0.5" />
          {t('Confirmo que tengo autorización para guardar esta información en este dispositivo.', 'I confirm I am authorized to store this information on this device.')}
        </label>
      )}
      <label className="flex items-start gap-2.5 text-sm">
        <Checkbox checked={encrypt} onCheckedChange={(v) => setEncrypt(v === true)} className="mt-0.5" />
        <span>
          {t('Cifrar con contraseña (AES-GCM 256)', 'Encrypt with a passphrase (AES-GCM 256)')}
          <span className="block text-[12px] text-fg-muted">{t('Sin la contraseña no se puede recuperar.', 'It cannot be recovered without the passphrase.')}</span>
        </span>
      </label>
      {encrypt && (
        <div className="grid gap-3 sm:grid-cols-2">
          <Input type="password" placeholder={t('Contraseña (mín. 8 caracteres)', 'Passphrase (min. 8 characters)')} value={pass} onChange={(e) => setPass(e.target.value)} autoComplete="new-password" />
          <Input type="password" placeholder={t('Repetir contraseña', 'Repeat passphrase')} value={pass2} onChange={(e) => setPass2(e.target.value)} autoComplete="new-password" />
        </div>
      )}
      <div className="flex justify-end">
        <Button
          variant="accent"
          disabled={!canSave}
          onClick={async () => {
            setBusy(true);
            const ok = await saveSession(useApp.getState().session, { passphrase: encrypt ? pass : undefined });
            setBusy(false);
            if (ok) {
              markSaved();
              toast(t('Sesión guardada en este dispositivo', 'Session saved on this device'));
              onSaved();
            } else toast(t('No hay espacio de almacenamiento disponible', 'No storage space available'), 'error');
          }}
        >
          {encrypt ? <Lock /> : <Save />}
          {t('Guardar sesión', 'Save session')}
        </Button>
      </div>
    </div>
  );
}

function usePassPrompt() {
  const { t } = useI18n();
  return (meta: SavedSessionMeta) => (meta.encrypted ? (window.prompt(t('Contraseña de la sesión cifrada', 'Passphrase of the encrypted session')) ?? undefined) : undefined);
}

function OpenTab({ list, onChange, onOpened }: { list: SavedSessionMeta[]; onChange: () => void; onOpened: () => void }) {
  const { t, date } = useI18n();
  const replace = useApp((s) => s.replaceSession);
  const ask = usePassPrompt();
  const fileRef = React.useRef<HTMLInputElement>(null);

  const open = async (m: SavedSessionMeta, duplicate = false) => {
    try {
      const s = await openSession(m.id, ask(m));
      if (duplicate) {
        s.meta.id = uid('ses');
        s.meta.label = `${s.meta.label || m.label} (${t('copia', 'copy')})`;
        s.meta.createdAt = new Date().toISOString();
      }
      replace(s);
      toast(duplicate ? t('Sesión duplicada', 'Session duplicated') : t('Sesión abierta', 'Session opened'));
      onOpened();
    } catch {
      toast(t('No se pudo abrir (¿contraseña incorrecta?)', 'Could not open (wrong passphrase?)'), 'error');
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="secondary" onClick={() => fileRef.current?.click()}>
          <Upload /> {t('Importar JSON', 'Import JSON')}
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (!file) return;
            const { session, error } = parseSession(await file.text());
            if (!session) return toast(t('Archivo inválido: ', 'Invalid file: ') + error, 'error');
            replace(session);
            toast(t('Configuración importada', 'Configuration imported'));
            onOpened();
          }}
        />
      </div>
      {list.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border-strong p-6 text-center text-sm text-fg-muted">{t('No hay sesiones guardadas en este dispositivo.', 'No sessions saved on this device.')}</div>
      ) : (
        <ul className="divide-y divide-border rounded-xl hairline">
          {list.map((m) => (
            <li key={m.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 text-sm font-medium">
                  {m.encrypted && <Lock className="size-3.5 text-fg-muted" />}
                  <span className="truncate">{m.label}</span>
                  {m.isDemo && <span className="rounded-full bg-surface-2 px-1.5 text-[10px] text-fg-muted">demo</span>}
                </div>
                <div className="text-[12px] text-fg-subtle">
                  {m.clientName ?? '—'} · v{m.proposalVersion} · {date(m.savedAt, { dateStyle: 'medium', timeStyle: 'short' })}
                </div>
              </div>
              <Button size="sm" variant="secondary" onClick={() => open(m)}>
                <FolderOpen /> {t('Abrir', 'Open')}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => open(m, true)} aria-label={t('Duplicar', 'Duplicate')}>
                <Copy />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                aria-label={t('Eliminar', 'Delete')}
                onClick={() => {
                  if (window.confirm(t('¿Eliminar esta sesión guardada?', 'Delete this saved session?'))) {
                    deleteSession(m.id);
                    onChange();
                  }
                }}
              >
                <Trash2 />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function summarize(s: Session) {
  const d = deriveCached(s);
  const mod = d.financial.scenarios.find((x) => x.id === 'moderate');
  return {
    client: clientName(s),
    tier: s.proposal.tier,
    infra: s.infraMode,
    oneTime: d.proposal.oneTimeOurs,
    monthly: d.proposal.monthlyOurs,
    investment: d.financial.costBasis.investment,
    monthlyCost: d.financial.costBasis.monthly,
    roi: mod?.projection.roiPct ?? null,
    payback: mod?.projection.paybackMonths ?? null,
    deals: d.unit ? d.financial.costBasis.investment / d.unit.contributionPerOp : null,
    agents: d.enabledAgents.length,
  };
}

function CompareTab({ list }: { list: SavedSessionMeta[] }) {
  const { t, l, money, pct, months, num } = useI18n();
  const current = useApp((s) => s.session);
  const ask = usePassPrompt();
  const [other, setOther] = React.useState<Session | null>(null);
  const a = summarize(current);
  const b = other ? summarize(other) : null;
  const tierName = (x: string) => (x === 'custom' ? t('Personalizada', 'Custom') : l(TIER_BY_ID[x as keyof typeof TIER_BY_ID].name));
  const rows: [string, (x: ReturnType<typeof summarize>) => string][] = [
    [t('Cliente', 'Client'), (x) => x.client ?? '—'],
    [t('Nivel', 'Tier'), (x) => tierName(x.tier)],
    [t('Agentes', 'Agents'), (x) => num(x.agents)],
    [t('Infraestructura', 'Infrastructure'), (x) => x.infra],
    [t('Implementación (nuestra)', 'Implementation (ours)'), (x) => money(x.oneTime)],
    [t('Mensualidad (nuestra)', 'Monthly fee (ours)'), (x) => money(x.monthly)],
    [t('Inversión considerada en ROI', 'Investment used in ROI'), (x) => money(x.investment)],
    [t('Costo mensual considerado', 'Monthly cost used'), (x) => money(x.monthlyCost)],
    [t('ROI escenario moderado', 'Moderate scenario ROI'), (x) => (x.roi === null ? '—' : pct(x.roi / 100))],
    [t('Recuperación (moderado)', 'Payback (moderate)'), (x) => months(x.payback)],
    [t('Operaciones para recuperar la inversión', 'Deals to recover investment'), (x) => (x.deals === null ? '—' : num(x.deals, 1))],
  ];
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-fg-muted">{t('Comparar la sesión actual con:', 'Compare current session with:')}</span>
        {list.map((m) => (
          <Button
            key={m.id}
            size="sm"
            variant="secondary"
            onClick={async () => {
              try {
                setOther(await openSession(m.id, ask(m)));
              } catch {
                toast(t('No se pudo abrir', 'Could not open'), 'error');
              }
            }}
          >
            {m.encrypted && <Lock />} {m.label}
          </Button>
        ))}
        {list.length === 0 && <span className="text-fg-subtle">{t('Guarde al menos una sesión para comparar.', 'Save at least one session to compare.')}</span>}
      </div>
      <div className="overflow-x-auto rounded-xl hairline">
        <table className="w-full text-sm">
          <thead className="bg-surface-2 text-left text-[12px] text-fg-muted">
            <tr>
              <th className="px-3 py-2 font-medium">{t('Indicador', 'Metric')}</th>
              <th className="px-3 py-2 text-right font-medium">{t('Actual', 'Current')}</th>
              <th className="px-3 py-2 text-right font-medium">{other ? other.meta.label || t('Guardada', 'Saved') : '—'}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, f]) => (
              <tr key={label} className="border-t border-border">
                <td className="px-3 py-2 text-fg-muted">{label}</td>
                <td className="tabular px-3 py-2 text-right">{f(a)}</td>
                <td className="tabular px-3 py-2 text-right">{b ? f(b) : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
