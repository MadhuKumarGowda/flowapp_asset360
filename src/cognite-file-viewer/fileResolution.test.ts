import type { CogniteClient, FileInfo } from '@cognite/sdk';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { makeClient } from '../__mocks__/cogniteClient';

import { clearAllFileCache, clearFileCache, resolveFileDownloadConfig } from './fileResolution';

describe(resolveFileDownloadConfig.name, () => {
  let post: ReturnType<typeof vi.fn>;
  let pdfTemporaryLink: ReturnType<typeof vi.fn>;
  let client: CogniteClient;

  beforeEach(() => {
    clearAllFileCache();
    post = vi.fn(() => Promise.resolve({ data: { items: [{ downloadUrl: 'https://download.test/file' }] } }));
    pdfTemporaryLink = vi.fn(() => Promise.resolve({ temporaryLink: 'https://preview.test/file.pdf' }));
    client = makeClient({ post, documents: { preview: { pdfTemporaryLink } } });
  });

  it('requests an extended-expiry download link for natively supported files', async () => {
    // Arrange
    const file = makeFile({ id: 1, name: 'a.pdf', mimeType: 'application/pdf' });

    // Act
    const result = await resolveFileDownloadConfig(client, file);

    // Assert
    expect(post).toHaveBeenCalledWith('/api/v1/projects/proj/files/downloadlink', {
      data: { items: [{ id: 1 }] },
      params: { extendedExpiration: true },
    });
    expect(result).toEqual({ url: 'https://download.test/file', mimeType: 'application/pdf' });
  });

  it('converts Office documents to PDF through the document preview API', async () => {
    const file = makeFile({ id: 2, name: 'plan.docx' });

    const result = await resolveFileDownloadConfig(client, file);

    expect(pdfTemporaryLink).toHaveBeenCalledWith(2);
    expect(post).not.toHaveBeenCalled();
    expect(result).toEqual({ url: 'https://preview.test/file.pdf', mimeType: 'application/pdf' });
  });

  it('caches the resolved link per project and file', async () => {
    const file = makeFile({ id: 3, name: 'a.png' });

    await resolveFileDownloadConfig(client, file);
    await resolveFileDownloadConfig(client, file);

    expect(post).toHaveBeenCalledTimes(1);
  });

  it('fetches a fresh link after the cache entry is cleared', async () => {
    const file = makeFile({ id: 4, name: 'a.png' });
    await resolveFileDownloadConfig(client, file);

    clearFileCache(4, 'proj');
    await resolveFileDownloadConfig(client, file);

    expect(post).toHaveBeenCalledTimes(2);
  });

  it('does not clear a project-scoped entry when no project is given', async () => {
    const file = makeFile({ id: 5, name: 'a.png' });
    await resolveFileDownloadConfig(client, file);

    clearFileCache(5);
    await resolveFileDownloadConfig(client, file);

    // The key is "proj:5", so the un-prefixed clear leaves the entry in place.
    expect(post).toHaveBeenCalledTimes(1);
  });

  it('throws for file types it cannot preview', async () => {
    const file = makeFile({ id: 6, name: 'archive.zip', mimeType: 'application/zip' });

    await expect(resolveFileDownloadConfig(client, file)).rejects.toThrow('Unsupported file type');
  });

  it('throws when the API returns no download URL', async () => {
    post.mockResolvedValue({ data: { items: [] } });

    await expect(resolveFileDownloadConfig(client, makeFile({ id: 7, name: 'a.pdf' }))).rejects.toThrow(
      'No download URL for file 7'
    );
  });
});

function makeFile(file: Partial<FileInfo>): FileInfo {
  return file as FileInfo;
}
