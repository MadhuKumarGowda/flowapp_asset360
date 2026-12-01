import { Badge } from '@cognite/aura/components/badge';
import { Button } from '@cognite/aura/components/button';
import { Card, CardContent, CardHeader, CardTitle } from '@cognite/aura/components/card';
import { Tabs, TabsList, TabsPanel, TabsTrigger } from '@cognite/aura/components/tabs';
import { IconArrowUp } from '@tabler/icons-react';

import type { InstanceRef } from '../services/AssetDataService';
import { TABS, type Asset360Tab } from '../state/appState';
import { useAsset360ViewModel } from '../viewmodels/useAsset360ViewModel';

import { ActivitiesTab } from './ActivitiesTab';
import { FilesTab } from './FilesTab';
import { HierarchyTab } from './HierarchyTab';
import { SectionBoundary } from './SectionBoundary';
import { TimeSeriesTab } from './TimeSeriesTab';

const TAB_LABELS: Record<Asset360Tab, string> = {
  timeseries: 'Time series',
  activities: 'Activities',
  files: 'Files',
  hierarchy: 'Hierarchy',
};

function isTab(value: unknown): value is Asset360Tab {
  return TABS.some((tab) => tab === value);
}

/** Opens the parent asset, so the engineer can move back up the hierarchy. */
function ParentButton({ parent, onSelect }: { parent: InstanceRef; onSelect: (ref: InstanceRef) => void }) {
  return (
    <Button variant="outline" size="sm" onClick={() => onSelect(parent)}>
      <IconArrowUp aria-hidden />
      Parent: {parent.externalId}
    </Button>
  );
}

export function AssetPanel() {
  const vm = useAsset360ViewModel();

  return (
    <div className="flex flex-col gap-4">
      <Button variant="ghost" size="sm" className="self-start" onClick={vm.clearAsset}>
        Back to search
      </Button>

      <Card>
        <CardHeader>
          <SectionBoundary
            section={vm.asset}
            label="asset details"
            isEmpty={(asset) => asset === null}
            emptyTitle="Asset not found"
            emptyDescription="It may have been removed or you may not have access."
          >
            {(asset) =>
              asset ? (
                <div className="flex flex-col gap-2">
                  <CardTitle as="h2">{asset.name}</CardTitle>
                  {asset.description ? <p className="text-muted-foreground">{asset.description}</p> : null}
                  <div className="flex flex-wrap items-center gap-2">
                    {asset.assetClass ? <Badge variant="mountain">Class: {asset.assetClass.externalId}</Badge> : null}
                    {asset.type ? <Badge variant="nordic">Type: {asset.type.externalId}</Badge> : null}
                    {asset.parent ? <ParentButton parent={asset.parent} onSelect={vm.selectAsset} /> : null}
                  </div>
                </div>
              ) : null
            }
          </SectionBoundary>
        </CardHeader>

        <CardContent>
          <Tabs
            value={vm.state.tab}
            onValueChange={(value) => {
              if (isTab(value)) vm.setTab(value);
            }}
          >
            <TabsList>
              {TABS.map((tab) => (
                <TabsTrigger key={tab} value={tab}>
                  {TAB_LABELS[tab]}
                </TabsTrigger>
              ))}
            </TabsList>
            <TabsPanel value="timeseries">
              <TimeSeriesTab />
            </TabsPanel>
            <TabsPanel value="activities">
              <ActivitiesTab />
            </TabsPanel>
            <TabsPanel value="files">
              <FilesTab />
            </TabsPanel>
            <TabsPanel value="hierarchy">
              <HierarchyTab />
            </TabsPanel>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
