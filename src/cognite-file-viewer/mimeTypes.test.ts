import { describe, expect, it } from 'vitest';

import {
  doesDocumentPreviewApiSupportFile,
  getComputedMimeType,
  getViewerType,
  inferMimeTypeFromUrl,
  isNativelySupportedMimeType,
} from './mimeTypes';

const DOCX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

describe('mimeTypes', () => {
  describe(getViewerType.name, () => {
    it.each([
      ['application/pdf', 'pdf'],
      [DOCX_MIME, 'pdf'],
      ['image/png', 'image'],
      ['image/jpg', 'image'],
      ['image/svg', 'image'],
      ['text/csv', 'text'],
      ['application/txt', 'text'],
      ['application/zip', 'unsupported'],
      [undefined, 'unsupported'],
    ] as const)('maps %s to %s', (mimeType, expected) => {
      expect(getViewerType(mimeType)).toBe(expected);
    });
  });

  describe(getComputedMimeType.name, () => {
    it('prefers the stored MIME type and canonicalises aliases', () => {
      expect(getComputedMimeType({ mimeType: 'image/jpg', name: 'x.png' })).toBe('image/jpeg');
      expect(getComputedMimeType({ mimeType: 'image/tif' })).toBe('image/tiff');
      expect(getComputedMimeType({ mimeType: 'application/txt' })).toBe('text/plain');
      expect(getComputedMimeType({ mimeType: 'application/pdf' })).toBe('application/pdf');
    });

    it('falls back to the file extension', () => {
      expect(getComputedMimeType({ name: 'report.PDF' })).toBe('application/pdf');
    });

    it('returns undefined when nothing identifies the file', () => {
      expect(getComputedMimeType({})).toBeUndefined();
      expect(getComputedMimeType({ name: 'README' })).toBeUndefined();
    });
  });

  describe(inferMimeTypeFromUrl.name, () => {
    it('ignores query strings and fragments', () => {
      expect(inferMimeTypeFromUrl('https://files.test/a/b.png?sig=1#top')).toBe('image/png');
    });

    it('returns undefined for unknown, missing or hidden-file extensions', () => {
      expect(inferMimeTypeFromUrl('https://files.test/a.bin')).toBeUndefined();
      expect(inferMimeTypeFromUrl('https://files.test/noext')).toBeUndefined();
      expect(inferMimeTypeFromUrl('.gitignore')).toBeUndefined();
      expect(inferMimeTypeFromUrl('trailing.')).toBeUndefined();
    });
  });

  describe(isNativelySupportedMimeType.name, () => {
    it('accepts PDF, images and text, and rejects others', () => {
      expect(isNativelySupportedMimeType('application/pdf')).toBe(true);
      expect(isNativelySupportedMimeType('image/webp')).toBe(true);
      expect(isNativelySupportedMimeType(DOCX_MIME)).toBe(false);
      expect(isNativelySupportedMimeType(undefined)).toBe(false);
      expect(isNativelySupportedMimeType(null)).toBe(false);
    });
  });

  describe(doesDocumentPreviewApiSupportFile.name, () => {
    it('recognises Office documents by MIME type or extension', () => {
      expect(doesDocumentPreviewApiSupportFile({ mimeType: DOCX_MIME })).toBe(true);
      expect(doesDocumentPreviewApiSupportFile({ name: 'sheet.xlsx' })).toBe(true);
    });

    it('rejects everything else', () => {
      expect(doesDocumentPreviewApiSupportFile({ mimeType: 'application/zip', name: 'a.zip' })).toBe(false);
      expect(doesDocumentPreviewApiSupportFile({})).toBe(false);
    });
  });
});
