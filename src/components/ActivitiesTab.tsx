import { useAsset360ViewModel } from '../viewmodels/useAsset360ViewModel';

import { SectionBoundary } from './SectionBoundary';
import { TruncationNotice } from './TruncationNotice';

function formatTime(value: string | undefined): string {
  if (!value) return '–';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

export function ActivitiesTab() {
  const vm = useAsset360ViewModel();

  return (
    <div className="pt-4">
      <SectionBoundary
        section={vm.activities}
        label="activities"
        isEmpty={(result) => result.items.length === 0}
        emptyTitle="No activities"
        emptyDescription="No activities are linked to this asset."
      >
        {(result) => (
          <>
            <ul aria-label="Activities">
              {result.items.map((item) => (
                <li key={`${item.space}/${item.externalId}`} className="border-b py-3">
                  <p className="font-medium">{item.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {formatTime(item.startTime)} – {formatTime(item.endTime)}
                  </p>
                  {item.description ? <p className="text-sm">{item.description}</p> : null}
                </li>
              ))}
            </ul>
            <TruncationNotice truncated={result.truncated} />
          </>
        )}
      </SectionBoundary>
    </div>
  );
}
