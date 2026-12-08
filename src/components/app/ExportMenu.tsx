import { Download, FileJson, FileSpreadsheet, FileText, Printer, ClipboardList } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dropdown, DropdownContent, DropdownItem, DropdownLabel, DropdownSeparator, DropdownTrigger } from '@/components/ui/dropdown';
import { exportAssessmentCSV, exportFinancialCSV, exportJSON } from '@/export/data';
import { useI18n } from '@/lib/i18n';
import { deriveCached } from '@/state/hooks';
import { useApp } from '@/state/store';
import { toast } from './toast';

export function ExportMenu({ compact }: { compact?: boolean }) {
  const { t, ctx, lang } = useI18n();
  const run = async (fn: () => void | Promise<void>, ok: string) => {
    try {
      await fn();
      useApp.getState().markSaved();
      toast(ok);
    } catch (e) {
      toast(t('No se pudo exportar: ', 'Export failed: ') + (e as Error).message, 'error');
    }
  };
  const s = () => useApp.getState().session;
  return (
    <Dropdown>
      <DropdownTrigger asChild>
        <Button size={compact ? 'icon-sm' : 'sm'} variant="ghost" aria-label={t('Exportar', 'Export')}>
          <Download />
          {!compact && t('Exportar', 'Export')}
        </Button>
      </DropdownTrigger>
      <DropdownContent align="end">
        <DropdownLabel>{t('Para el cliente', 'For the client')}</DropdownLabel>
        <DropdownItem onSelect={() => run(async () => (await import('@/export/pdf')).exportPDF(s(), deriveCached(s()), ctx), t('PDF generado', 'PDF generated'))}>
          <FileText /> {t('Propuesta comercial (PDF)', 'Commercial proposal (PDF)')}
        </DropdownItem>
        <DropdownItem onSelect={() => run(async () => (await import('@/export/print')).printProposal(s(), deriveCached(s()), ctx), t('Vista imprimible abierta', 'Printable view opened'))}>
          <Printer /> {t('Versión imprimible', 'Printable version')}
        </DropdownItem>
        <DropdownItem onSelect={() => run(() => exportFinancialCSV(s(), deriveCached(s()), ctx), t('CSV financiero descargado', 'Financial CSV downloaded'))}>
          <FileSpreadsheet /> {t('Resumen financiero (CSV)', 'Financial summary (CSV)')}
        </DropdownItem>
        <DropdownSeparator />
        <DropdownLabel>{t('Datos de la sesión', 'Session data')}</DropdownLabel>
        <DropdownItem onSelect={() => run(() => exportAssessmentCSV(s(), ctx), t('Datos de la reunión descargados', 'Meeting data downloaded'))}>
          <ClipboardList /> {t('Datos recopilados en la reunión (CSV)', 'Data collected in the meeting (CSV)')}
        </DropdownItem>
        <DropdownItem onSelect={() => run(() => exportJSON(s(), lang), t('Configuración exportada', 'Configuration exported'))}>
          <FileJson /> {t('Configuración completa (JSON)', 'Full configuration (JSON)')}
        </DropdownItem>
      </DropdownContent>
    </Dropdown>
  );
}
