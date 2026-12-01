import type { CogniteClient } from '@cognite/sdk';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { makeClient } from '../__mocks__/cogniteClient';

import { clearAllFileCache } from './fileResolution';
import { CogniteFileViewer } from './CogniteFileViewer';
import { clearAnnotationCache } from './useDocumentAnnotations';

// vi.mock is unavoidable here: pdf.js needs a canvas and a web worker, neither of which exists in happy-dom.
// The mock keeps the same contract (Document reports its page count, Page reports its natural size).
vi.mock('react-pdf', async () => {
  const React = await import('react');
  return {
    pdfjs: { GlobalWorkerOptions: {} },
    Document: ({
      file,
      children,
      onLoadSuccess,
    }: {
      file: string;
      children: React.ReactNode;
      onLoadSuccess?: (info: { numPages: number }) => void;
    }) => {
      React.useEffect(() => {
        onLoadSuccess?.({ numPages: 3 });
      }, [onLoadSuccess]);
      return React.createElement('div', { 'data-testid': 'pdf-document', 'data-file': file }, children);
    },
    Page: ({
      pageNumber,
      onLoadSuccess,
    }: {
      pageNumber: number;
      onLoadSuccess?: (page: { originalWidth: number; originalHeight: number }) => void;
    }) => {
      React.useEffect(() => {
        onLoadSuccess?.({ originalWidth: 600, originalHeight: 800 });
      }, [onLoadSuccess]);
      return React.createElement('div', { 'data-testid': 'pdf-page' }, `page ${pageNumber}`);
    },
  };
});

const PDF = { type: 'url', url: 'https://files.test/a.pdf', mimeType: 'application/pdf' } as const;

describe(CogniteFileViewer.name, () => {
  beforeEach(() => {
    clearAllFileCache();
    clearAnnotationCache();
    // happy-dom does not measure layout.
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      }
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('shows the loading message while the file resolves', () => {
    render(<CogniteFileViewer source={{ type: 'internalId', id: 1 }} client={pendingClient()} />);

    expect(screen.getByText('Loading file...')).toBeInTheDocument();
  });

  it('lets callers replace the loading message', () => {
    render(
      <CogniteFileViewer
        source={{ type: 'internalId', id: 1 }}
        client={pendingClient()}
        renderLoading={() => <p>Please wait</p>}
      />
    );

    expect(screen.getByText('Please wait')).toBeInTheDocument();
  });

  it('renders a PDF page and reports the page count', async () => {
    const onDocumentLoad = vi.fn();

    render(<CogniteFileViewer source={PDF} onDocumentLoad={onDocumentLoad} />);

    expect(await screen.findByTestId('pdf-document')).toHaveAttribute('data-file', 'https://files.test/a.pdf');
    expect(screen.getByTestId('pdf-page')).toHaveTextContent('page 1');
    await waitFor(() => expect(onDocumentLoad).toHaveBeenCalledWith({ numPages: 3 }));
  });

  it('shows the requested page and calls the custom overlay with the page size', async () => {
    const renderOverlay = vi.fn(() => <span data-testid="overlay" />);
    // Give the page wrapper a measurable size so the overlay renders.
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(600);
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(800);

    render(<CogniteFileViewer source={PDF} page={2} renderOverlay={renderOverlay} />);

    expect(await screen.findByTestId('pdf-page')).toHaveTextContent('page 2');
    expect(await screen.findByTestId('overlay')).toBeInTheDocument();
    expect(renderOverlay).toHaveBeenCalledWith(
      expect.objectContaining({ originalWidth: 600, originalHeight: 800, pageNumber: 2, rotation: 0 })
    );
  });

  it('reports an error when the source cannot be resolved', async () => {
    render(<CogniteFileViewer source={{ type: 'internalId', id: 1 }} />);

    expect(await screen.findByText(/CogniteClient is required/)).toBeInTheDocument();
  });

  it('lets callers replace the error message', async () => {
    render(
      <CogniteFileViewer
        source={{ type: 'internalId', id: 1 }}
        renderError={(error) => <p>Custom: {error.message.slice(0, 15)}</p>}
      />
    );

    expect(await screen.findByText('Custom: CogniteClient i')).toBeInTheDocument();
  });

  it('loads PDF annotations for an instance-id file and reports clicks', async () => {
    // Arrange
    const query = vi.fn(() =>
      Promise.resolve({
        items: {
          annotations: [
            {
              instanceType: 'edge',
              space: 'sp',
              externalId: 'e1',
              type: { space: 'sp', externalId: 'diagrams.AssetLink' },
              endNode: { space: 'sp', externalId: 'asset-1' },
              properties: {
                cdf_cdm: {
                  'CogniteDiagramAnnotation/v1': {
                    status: 'Approved',
                    startNodeText: 'P-101',
                    startNodePageNumber: 1,
                    startNodeXMin: 0.1,
                    startNodeXMax: 0.2,
                    startNodeYMin: 0.1,
                    startNodeYMax: 0.2,
                  },
                },
              },
            },
          ],
        },
        nextCursor: {},
      })
    );
    const client = pdfClient(query);
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(600);
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(800);
    const onAnnotationClick = vi.fn();

    // Act
    const { container } = render(
      <CogniteFileViewer
        source={{ type: 'instanceId', space: 'sp', externalId: 'pid' }}
        client={client}
        onAnnotationClick={onAnnotationClick}
      />
    );
    await waitFor(() => expect(container.querySelector('svg rect')).not.toBeNull());
    const rect = container.querySelector('svg rect');
    if (!rect) throw new Error('annotation not rendered');
    fireEvent.click(rect);

    // Assert
    expect(onAnnotationClick).toHaveBeenCalledWith(expect.objectContaining({ text: 'P-101' }));
  });

  it('does not load annotations when they are turned off', async () => {
    const query = vi.fn();
    const client = pdfClient(query);

    render(
      <CogniteFileViewer
        source={{ type: 'instanceId', space: 'sp', externalId: 'pid' }}
        client={client}
        showAnnotations={false}
      />
    );

    await screen.findByTestId('pdf-page');
    expect(query).not.toHaveBeenCalled();
  });

  describe('text files', () => {
    it('shows the file contents', async () => {
      stubFetch({ ok: true, text: 'line one\nline two' });

      render(<CogniteFileViewer source={{ type: 'url', url: 'https://files.test/a.txt' }} />);

      expect(await screen.findByText(/line one/)).toBeInTheDocument();
    });

    it('shows an error when the download fails', async () => {
      stubFetch({ ok: false, status: 404 });

      render(<CogniteFileViewer source={{ type: 'url', url: 'https://files.test/a.txt' }} />);

      expect(await screen.findByText(/HTTP 404/)).toBeInTheDocument();
    });
  });

  describe('images', () => {
    beforeEach(() => {
      vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:preview'), revokeObjectURL: vi.fn() }));
      vi.spyOn(HTMLImageElement.prototype, 'naturalWidth', 'get').mockReturnValue(400);
      vi.spyOn(HTMLImageElement.prototype, 'naturalHeight', 'get').mockReturnValue(200);
    });

    it('shows the image once it has loaded and reports its natural size to a custom overlay', async () => {
      // Arrange
      stubFetch({ ok: true, blob: new Blob(['x'], { type: 'image/png' }) });
      const renderOverlay = vi.fn(() => <span data-testid="overlay" />);

      // Act
      const { container } = render(
        <CogniteFileViewer
          source={{ type: 'url', url: 'https://files.test/a.png' }}
          rotation={90}
          renderOverlay={renderOverlay}
        />
      );
      const image = await waitFor(() => {
        const found = container.querySelector('img');
        if (!found) throw new Error('image not rendered yet');
        return found;
      });
      fireEvent.load(image);

      // Assert
      expect(await screen.findByTestId('overlay')).toBeInTheDocument();
      expect(renderOverlay).toHaveBeenCalledWith(
        expect.objectContaining({ originalWidth: 400, originalHeight: 200, rotation: 90 })
      );
    });

    it('shows an error when the image download fails', async () => {
      stubFetch({ ok: false, status: 500 });

      render(<CogniteFileViewer source={{ type: 'url', url: 'https://files.test/a.png' }} />);

      expect(await screen.findByText(/HTTP 500/)).toBeInTheDocument();
    });

    it('uses a custom error renderer', async () => {
      stubFetch({ ok: false, status: 500 });

      render(
        <CogniteFileViewer
          source={{ type: 'url', url: 'https://files.test/a.png' }}
          renderError={(error) => <p>Image problem: {error.message}</p>}
        />
      );

      expect(await screen.findByText('Image problem: HTTP 500')).toBeInTheDocument();
    });
  });

  describe('unsupported files', () => {
    it('says the type cannot be previewed', async () => {
      render(<CogniteFileViewer source={{ type: 'url', url: 'https://files.test/a.zip', mimeType: 'application/zip' }} />);

      expect(await screen.findByText('Unsupported file type: application/zip')).toBeInTheDocument();
    });

    it('lets callers replace the message', async () => {
      render(
        <CogniteFileViewer
          source={{ type: 'url', url: 'https://files.test/a.zip', mimeType: 'application/zip' }}
          renderUnsupported={(mimeType) => <p>No viewer for {mimeType}</p>}
        />
      );

      expect(await screen.findByText('No viewer for application/zip')).toBeInTheDocument();
    });

    it('says so when the type is unknown', async () => {
      render(<CogniteFileViewer source={{ type: 'url', url: 'https://files.test/blob' }} />);

      expect(await screen.findByText('Unsupported file type')).toBeInTheDocument();
    });
  });
});

/** A client whose file lookup never finishes, to observe the loading state. */
function pendingClient(): CogniteClient {
  return makeClient({ files: { retrieve: () => new Promise(() => undefined) } });
}

/** A client that resolves one PDF file and answers annotation queries with `query`. */
function pdfClient(query: ReturnType<typeof vi.fn>): CogniteClient {
  return makeClient({
    files: { retrieve: vi.fn(() => Promise.resolve([{ id: 9, name: 'pid.pdf', mimeType: 'application/pdf' }])) },
    post: vi.fn(() => Promise.resolve({ data: { items: [{ downloadUrl: 'https://download.test/pid.pdf' }] } })),
    instances: { query },
  });
}

function stubFetch(response: { ok: boolean; status?: number; text?: string; blob?: Blob }) {
  vi.stubGlobal(
    'fetch',
    vi.fn(() =>
      Promise.resolve({
        ok: response.ok,
        status: response.status ?? 200,
        text: () => Promise.resolve(response.text ?? ''),
        blob: () => Promise.resolve(response.blob ?? new Blob([])),
      })
    )
  );
}
