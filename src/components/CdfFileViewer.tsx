import { useCogniteSdk } from '@cognite/app-sdk/react';
import { Alert, AlertDescription } from '@cognite/aura/components/alert';
import { EmptyState, EmptyStateDescription, EmptyStateTitle } from '@cognite/aura/components/empty-state';
import { Skeleton } from '@cognite/aura/components/skeleton';
import { lazy, Suspense } from 'react';

import type { InstanceRef } from '../services/AssetDataService';

// Lazy so the PDF engine is only downloaded when a file is actually opened.
const CogniteFileViewer = lazy(() =>
  import('../cognite-file-viewer').then((module) => ({ default: module.CogniteFileViewer }))
);

const loadingPreview = () => <Skeleton className="h-96 w-full" aria-label="Loading file preview" />;

const previewError = (error: Error) => (
  <Alert variant="error">
    <AlertDescription>Could not load the file: {error.message}</AlertDescription>
  </Alert>
);

const unsupportedPreview = (mimeType: string | undefined) => (
  <EmptyState type="no-results">
    <EmptyStateTitle>No preview available</EmptyStateTitle>
    <EmptyStateDescription>
      {mimeType ? `Files of type ${mimeType} can't be previewed here.` : "This file type can't be previewed here."}
    </EmptyStateDescription>
  </EmptyState>
);

/** Previews a CDF file (PDF, image, text, Office) by data model instance id. */
export function CdfFileViewer({ file }: { file: InstanceRef }) {
  const client = useCogniteSdk();

  return (
    <Suspense fallback={loadingPreview()}>
      <CogniteFileViewer
        source={{ type: 'instanceId', space: file.space, externalId: file.externalId }}
        client={client}
        fitMode="width"
        showAnnotations={false}
        renderLoading={loadingPreview}
        renderError={previewError}
        renderUnsupported={unsupportedPreview}
        style={{ width: '100%', height: '600px' }}
      />
    </Suspense>
  );
}
