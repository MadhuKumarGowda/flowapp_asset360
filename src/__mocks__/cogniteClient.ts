import type { CogniteClient } from '@cognite/sdk';

/**
 * Members are typed `unknown` on purpose: tests hand in `vi.fn()` doubles with only the methods the
 * code under test calls, and the SDK's API classes are far too large to implement in full.
 */
type ClientParts = {
  project?: string;
  post?: unknown;
  files?: unknown;
  instances?: unknown;
  documents?: unknown;
};

/** A CogniteClient test double with only the given members; everything else is absent. */
export function makeClient(parts: ClientParts = {}): CogniteClient {
  return {
    project: parts.project ?? 'proj',
    post: parts.post,
    files: parts.files,
    instances: parts.instances,
    documents: parts.documents,
  } as Partial<CogniteClient> as CogniteClient;
}
