import { Button } from '@cognite/aura/components/button';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@cognite/aura/components/input-group';
import { IconX } from '@tabler/icons-react';
import { useRef, useState } from 'react';
import type { FormEvent } from 'react';

import { useAsset360ViewModel } from '../viewmodels/useAsset360ViewModel';

import { ListRowButton } from './ListRowButton';
import { SectionBoundary } from './SectionBoundary';

export function AssetSearch() {
  const { state, search, submitSearch, selectAsset } = useAsset360ViewModel();
  // In-flight input before submit is local-only; the submitted query is host-synced.
  const [draft, setDraft] = useState(state.query);
  const inputRef = useRef<HTMLInputElement>(null);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    submitSearch(draft);
  }

  function handleClear() {
    setDraft('');
    // Only reset the synced search if one was run; clearing unsubmitted text changes nothing else.
    if (state.query) submitSearch('');
    inputRef.current?.focus();
  }

  return (
    <div className="flex flex-col gap-4">
      <form className="flex gap-2" onSubmit={handleSubmit} role="search">
        {/* Aura's InputGroup border is transparent until hover; the emphasized border token keeps it visible. */}
        <InputGroup className="border-border-emphasized">
          <InputGroupInput
            ref={inputRef}
            aria-label="Search assets"
            placeholder="Search assets by name or description"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
          {draft ? (
            <InputGroupAddon align="inline-end">
              <InputGroupButton type="button" variant="ghost" size="icon-xs" aria-label="Clear search" onClick={handleClear}>
                <IconX aria-hidden />
              </InputGroupButton>
            </InputGroupAddon>
          ) : null}
        </InputGroup>
        <Button type="submit" variant="secondary">
          Search
        </Button>
      </form>

      {search.status === 'idle' ? (
        <p className="text-muted-foreground">Search for an asset flagged in your shift report.</p>
      ) : (
        <SectionBoundary
          section={search}
          label="search results"
          isEmpty={(items) => items.length === 0}
          emptyTitle="No assets found"
          emptyDescription="Try a different name or description."
        >
          {(items) => (
            <ul aria-label="Search results">
              {items.map((item) => (
                <li key={`${item.space}/${item.externalId}`} className="border-b">
                  <ListRowButton className="flex-col items-start justify-start" onClick={() => selectAsset(item)}>
                    <span className="block font-medium">{item.name}</span>
                    {item.description ? (
                      <span className="block text-sm text-muted-foreground">{item.description}</span>
                    ) : null}
                  </ListRowButton>
                </li>
              ))}
            </ul>
          )}
        </SectionBoundary>
      )}
    </div>
  );
}
