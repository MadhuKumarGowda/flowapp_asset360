import { Alert, AlertDescription } from '@cognite/aura/components/alert';
import { Button } from '@cognite/aura/components/button';
import { EmptyState, EmptyStateDescription, EmptyStateTitle } from '@cognite/aura/components/empty-state';
import { Skeleton } from '@cognite/aura/components/skeleton';
import type { ReactNode } from 'react';

import type { Section } from '../viewmodels/useAsset360ViewModel';

type SectionBoundaryProps<T> = {
  section: Section<T>;
  label: string;
  isEmpty: (data: T) => boolean;
  emptyTitle: string;
  emptyDescription: string;
  children: (data: T) => ReactNode;
};

/** Renders the loading, error and empty states shared by every data section. */
export function SectionBoundary<T>({
  section,
  label,
  isEmpty,
  emptyTitle,
  emptyDescription,
  children,
}: SectionBoundaryProps<T>) {
  if (section.status === 'idle' || section.status === 'pending') {
    return (
      <div role="status" aria-label={`Loading ${label}`} className="flex flex-col gap-2">
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-8 w-2/3" />
      </div>
    );
  }
  if (section.status === 'error' || section.data === undefined) {
    return (
      <Alert variant="error">
        <AlertDescription>
          <div className="flex items-center justify-between gap-3">
            <span>Could not load {label}.</span>
            <Button variant="outline" size="sm" onClick={section.refetch}>
              Retry
            </Button>
          </div>
        </AlertDescription>
      </Alert>
    );
  }
  if (isEmpty(section.data)) {
    return (
      <EmptyState type="no-results">
        <EmptyStateTitle>{emptyTitle}</EmptyStateTitle>
        <EmptyStateDescription>{emptyDescription}</EmptyStateDescription>
      </EmptyState>
    );
  }
  return <>{children(section.data)}</>;
}
