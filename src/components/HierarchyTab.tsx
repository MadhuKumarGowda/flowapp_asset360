import { useAsset360ViewModel } from '../viewmodels/useAsset360ViewModel';

import { ListRowButton } from './ListRowButton';
import { SectionBoundary } from './SectionBoundary';
import { TruncationNotice } from './TruncationNotice';

export function HierarchyTab() {
  const vm = useAsset360ViewModel();

  return (
    <div className="pt-4">
      <SectionBoundary
        section={vm.children}
        label="child assets"
        isEmpty={(result) => result.items.length === 0}
        emptyTitle="No child assets"
        emptyDescription="This asset has no children."
      >
        {(result) => (
          <>
            <ul aria-label="Child assets">
              {result.items.map((item) => (
                <li key={`${item.space}/${item.externalId}`} className="border-b">
                  <ListRowButton onClick={() => vm.selectAsset(item)}>{item.name}</ListRowButton>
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
