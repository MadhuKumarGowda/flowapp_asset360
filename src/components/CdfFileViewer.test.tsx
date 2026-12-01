import type { CogniteClient } from '@cognite/sdk';
import { render, renderHook, screen } from '@testing-library/react';
import { isValidElement, useContext } from 'react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import type { CogniteFileViewerProps } from '../cognite-file-viewer';

import { CdfFileViewer } from './CdfFileViewer';
import { FileViewerContext } from './fileViewerContext';

const client = { project: 'proj' } as Partial<CogniteClient> as CogniteClient;

// vi.mock is unavoidable here: both modules need a live host connection or the pdf.js engine, and the
// component under test only decides which props to hand them. The doubles record those props.
vi.mock('@cognite/app-sdk/react', () => ({ useCogniteSdk: () => client }));

let lastProps: CogniteFileViewerProps | undefined;
vi.mock('../cognite-file-viewer', () => ({
  CogniteFileViewer: (props: CogniteFileViewerProps) => {
    lastProps = props;
    return <div data-testid="viewer" />;
  },
}));

describe(CdfFileViewer.name, () => {
  it('opens the file by instance id with the SDK client, without annotations', async () => {
    render(<CdfFileViewer file={{ space: 'sp', externalId: 'f1' }} />);

    expect(await screen.findByTestId('viewer')).toBeInTheDocument();
    expect(lastProps?.source).toEqual({ type: 'instanceId', space: 'sp', externalId: 'f1' });
    expect(lastProps?.client).toBe(client);
    expect(lastProps?.showAnnotations).toBe(false);
  });

  it('shows Aura messages for loading, errors and unsupported types', async () => {
    render(<CdfFileViewer file={{ space: 'sp', externalId: 'f1' }} />);
    await screen.findByTestId('viewer');

    const { renderLoading, renderError, renderUnsupported } = lastProps ?? {};
    renderInto(renderLoading?.());
    expect(screen.getByLabelText('Loading file preview')).toBeInTheDocument();

    renderInto(renderError?.(new Error('HTTP 500')));
    expect(screen.getByText('Could not load the file: HTTP 500')).toBeInTheDocument();

    renderInto(renderUnsupported?.('application/zip'));
    expect(screen.getByText("Files of type application/zip can't be previewed here.")).toBeInTheDocument();

    renderInto(renderUnsupported?.(undefined));
    expect(screen.getByText("This file type can't be previewed here.")).toBeInTheDocument();
  });
});

describe('FileViewerContext default', () => {
  it('renders the CDF file viewer for a file', () => {
    const { result } = renderHook(() => useContext(FileViewerContext));

    const element = result.current({ space: 'sp', externalId: 'f1' });

    expect(isValidElement(element) && element.type).toBe(CdfFileViewer);
  });
});

function renderInto(node: ReactNode) {
  render(<>{node}</>);
}
