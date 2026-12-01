import { describe, expect, it } from 'vitest';

import {
  readDirectRelation,
  readNumber,
  readString,
  readViewProperties,
  toInstanceRef,
} from './instanceProperties';

describe('instanceProperties', () => {
  describe(readViewProperties.name, () => {
    it('returns the properties of the requested cdf_cdm view', () => {
      // Arrange
      const instance = makeInstance({ 'cdf_cdm': { 'CogniteAsset/v1': { name: 'Pump 1' } } });

      // Act
      const props = readViewProperties(instance, 'CogniteAsset');

      // Assert
      expect(props).toEqual({ name: 'Pump 1' });
    });

    it('returns an empty object when the view is missing', () => {
      expect(readViewProperties(makeInstance(undefined), 'CogniteAsset')).toEqual({});
      expect(readViewProperties(makeInstance({ cdf_cdm: {} }), 'CogniteAsset')).toEqual({});
    });
  });

  describe(readString.name, () => {
    it('returns non-empty strings only', () => {
      expect(readString({ a: 'x' }, 'a')).toBe('x');
      expect(readString({ a: '' }, 'a')).toBeUndefined();
      expect(readString({ a: 4 }, 'a')).toBeUndefined();
      expect(readString({}, 'a')).toBeUndefined();
    });
  });

  describe(readNumber.name, () => {
    it('returns finite numbers only', () => {
      expect(readNumber({ a: 4 }, 'a')).toBe(4);
      expect(readNumber({ a: Number.NaN }, 'a')).toBeUndefined();
      expect(readNumber({ a: '4' }, 'a')).toBeUndefined();
    });
  });

  describe(readDirectRelation.name, () => {
    it('returns a ref for a direct relation value', () => {
      expect(readDirectRelation({ parent: { space: 's', externalId: 'e' } }, 'parent')).toEqual({
        space: 's',
        externalId: 'e',
      });
    });

    it('returns undefined for anything else', () => {
      expect(readDirectRelation({ parent: 'x' }, 'parent')).toBeUndefined();
      expect(readDirectRelation({ parent: { space: 's' } }, 'parent')).toBeUndefined();
      expect(readDirectRelation({}, 'parent')).toBeUndefined();
    });
  });

  describe(toInstanceRef.name, () => {
    it('keeps only space and externalId', () => {
      const instance = { space: 's', externalId: 'e', version: 3 };

      expect(toInstanceRef(instance)).toEqual({ space: 's', externalId: 'e' });
    });
  });
});

function makeInstance(properties: Record<string, unknown> | undefined) {
  return { space: 'sp', externalId: 'ext', properties };
}
