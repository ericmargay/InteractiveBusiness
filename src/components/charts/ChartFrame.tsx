import * as React from 'react';
import { Table2, BarChart3 } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';

export interface TableView {
  columns: string[];
  rows: (string | number)[][];
}

/** Card for a chart with title, legend slot and an accessible table view toggle. */
export function ChartFrame({
  title,
  description,
  legend,
  table,
  children,
  className,
  height = 280,
  actions,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  legend?: React.ReactNode;
  table?: TableView;
  children: React.ReactNode;
  className?: string;
  height?: number;
  actions?: React.ReactNode;
}) {
  const { t } = useI18n();
  const [asTable, setAsTable] = React.useState(false);
  return (
    <Card className={cn('flex flex-col p-5', className)}>
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-[15px] font-semibold tracking-tight">{title}</h3>
          {description && <p className="mt-1 text-[12.5px] leading-relaxed text-fg-muted">{description}</p>}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {actions}
          {table && (
            <button
              type="button"
              onClick={() => setAsTable((v) => !v)}
              className="rounded-md p-1.5 text-fg-subtle hover:bg-surface-2 hover:text-fg"
              aria-label={asTable ? t('Ver gráfica', 'Show chart') : t('Ver tabla', 'Show table')}
              title={asTable ? t('Ver gráfica', 'Show chart') : t('Ver tabla', 'Show table')}
            >
              {asTable ? <BarChart3 className="size-4" /> : <Table2 className="size-4" />}
            </button>
          )}
        </div>
      </div>
      {legend && <div className="mb-3">{legend}</div>}
      {asTable && table ? (
        <div className="max-h-[360px] overflow-auto rounded-lg hairline scrollbar-thin" style={{ minHeight: height }}>
          <table className="w-full text-[12px]">
            <thead className="sticky top-0 bg-surface-2">
              <tr>
                {table.columns.map((c) => (
                  <th key={c} className="px-3 py-2 text-left font-medium text-fg-muted">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.rows.map((r, i) => (
                <tr key={i} className="border-t border-border">
                  {r.map((c, j) => (
                    <td key={j} className={cn('tabular px-3 py-1.5', j > 0 && 'text-right')}>
                      {c}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div style={{ height }} className="w-full min-w-0">
          {children}
        </div>
      )}
    </Card>
  );
}
