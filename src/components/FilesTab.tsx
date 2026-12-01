import { Button } from '@cognite/aura/components/button';
import { useContext } from 'react';

import { useAsset360ViewModel } from '../viewmodels/useAsset360ViewModel';

import { FileViewerContext } from './fileViewerContext';
import { ListRowButton } from './ListRowButton';
import { SectionBoundary } from './SectionBoundary';
import { TruncationNotice } from './TruncationNotice';

export function FilesTab() {
  const vm = useAsset360ViewModel();
  const renderFileViewer = useContext(FileViewerContext);

  if (vm.state.file) {
    return (
      <div className="flex flex-col gap-3 pt-4">
        <Button variant="ghost" size="sm" className="self-start" onClick={vm.clearFile}>
          Back to files
        </Button>
        {renderFileViewer(vm.state.file)}
      </div>
    );
  }

  return (
    <div className="pt-4">
      <SectionBoundary
        section={vm.files}
        label="files"
        isEmpty={(result) => result.items.length === 0}
        emptyTitle="No files"
        emptyDescription="No files are linked to this asset."
      >
        {(result) => (
          <>
            <ul aria-label="Files">
              {result.items.map((item) => (
                <li key={`${item.space}/${item.externalId}`} className="border-b">
                  <ListRowButton onClick={() => vm.selectFile(item)}>
                    <span className="font-medium">{item.name}</span>
                    {item.mimeType ? <span className="text-sm text-muted-foreground">{item.mimeType}</span> : null}
                  </ListRowButton>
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
