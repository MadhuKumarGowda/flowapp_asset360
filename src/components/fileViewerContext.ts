import { createContext, createElement } from 'react';
import type { ReactNode } from 'react';

import type { InstanceRef } from '../services/AssetDataService';

import { CdfFileViewer } from './CdfFileViewer';

export type RenderFileViewer = (file: InstanceRef) => ReactNode;

/** Injection point for the file preview, so tests can swap out the PDF/image renderer. */
export const FileViewerContext = createContext<RenderFileViewer>((file) => createElement(CdfFileViewer, { file }));
