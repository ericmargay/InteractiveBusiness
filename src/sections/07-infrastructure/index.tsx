import * as React from 'react';
import { Cloud, HardDrive, Sparkles } from 'lucide-react';
import { DetailsToggle, SectionHeader, SectionShell } from '@/components/common/Layout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useI18n } from '@/lib/i18n';
import { SECTIONS } from '../registry';
import { AiTab } from './AiTab';
import { CloudTab } from './CloudTab';
import { LocalTab } from './LocalTab';

type TabId = 'local' | 'cloud' | 'ai';
// Remember the open tab across section changes within the session.
let lastTab: TabId = 'local';

export default function InfrastructureSection() {
  const { t, l } = useI18n();
  const def = SECTIONS[6];
  const [tab, setTab] = React.useState<TabId>(lastTab);
  return (
    <SectionShell wide>
      <SectionHeader
        n={def.n}
        title={l(def.title)}
        subtitle={t(
          'Tres formas de operar la misma solución: servidores propios Apple Mac mini, servicios en la nube o una combinación. Los costos se calculan con supuestos editables y se reflejan en la comparativa y en la propuesta.',
          'Three ways to run the same solution: on-premise Apple Mac mini servers, cloud services, or a combination. Costs are computed from editable assumptions and flow into the comparison and the proposal.',
        )}
        actions={<DetailsToggle />}
      />
      <Tabs
        value={tab}
        onValueChange={(v) => {
          lastTab = v as TabId;
          setTab(v as TabId);
        }}
      >
        <TabsList className="max-w-full overflow-x-auto no-scrollbar">
          <TabsTrigger value="local">
            <HardDrive /> {t('Local (Mac mini)', 'Local (Mac mini)')}
          </TabsTrigger>
          <TabsTrigger value="cloud">
            <Cloud /> {t('Nube', 'Cloud')}
          </TabsTrigger>
          <TabsTrigger value="ai">
            <Sparkles /> {t('Consumo de IA', 'AI consumption')}
          </TabsTrigger>
        </TabsList>
        <TabsContent value="local">
          <LocalTab />
        </TabsContent>
        <TabsContent value="cloud">
          <CloudTab />
        </TabsContent>
        <TabsContent value="ai">
          <AiTab />
        </TabsContent>
      </Tabs>
    </SectionShell>
  );
}
