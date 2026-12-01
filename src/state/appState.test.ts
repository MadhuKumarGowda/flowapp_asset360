import { describe, expect, it } from 'vitest';

import { DEFAULT_APP_STATE, parseAppState, serializeAppState } from './appState';

describe('appState', () => {
  describe(parseAppState.name, () => {
    it('returns the default state when nothing was saved', () => {
      expect(parseAppState(undefined)).toEqual(DEFAULT_APP_STATE);
      expect(parseAppState('')).toEqual(DEFAULT_APP_STATE);
    });

    it('returns the default state for malformed JSON', () => {
      expect(parseAppState('{nope')).toEqual(DEFAULT_APP_STATE);
    });

    it('restores a valid saved state', () => {
      // Arrange
      const saved = {
        query: 'pump',
        asset: { space: 'sp', externalId: 'a1' },
        tab: 'activities',
        rangeDays: 30,
      };

      // Act
      const result = parseAppState(JSON.stringify(saved));

      // Assert
      expect(result).toEqual(saved);
    });

    it('restores the selected file', () => {
      const saved = {
        query: '',
        asset: { space: 'sp', externalId: 'a1' },
        file: { space: 'sp', externalId: 'f1' },
        tab: 'files',
        rangeDays: 7,
      };

      expect(parseAppState(JSON.stringify(saved))).toEqual(saved);
    });

    it('drops an invalid file reference', () => {
      const result = parseAppState(JSON.stringify({ file: { space: 's' } }));

      expect(result.file).toBeUndefined();
    });

    it('falls back per field when values are invalid', () => {
      const result = parseAppState(
        JSON.stringify({ query: 5, asset: { space: 's' }, tab: 'bogus', rangeDays: 3 })
      );

      expect(result).toEqual(DEFAULT_APP_STATE);
    });
  });

  describe(serializeAppState.name, () => {
    it('round-trips through parseAppState', () => {
      const state = { query: 'x', asset: { space: 's', externalId: 'e' }, tab: 'files', rangeDays: 1 } as const;

      expect(parseAppState(serializeAppState(state))).toEqual(state);
    });
  });
});
