import type { InstanceRef } from './AssetDataService';

export const CDM_SPACE = 'cdf_cdm';
export const CDM_VIEW_VERSION = 'v1';

/** The minimal shape of a node returned by the instances API that the app reads. */
export type RawInstance = {
  space: string;
  externalId: string;
  properties?: Record<string, unknown>;
};

export type PropertyBag = Record<string, unknown>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Returns the property bag of a Core Data Model view (e.g. `CogniteAsset/v1`) on an instance. */
export function readViewProperties(instance: RawInstance, viewExternalId: string): PropertyBag {
  const space = instance.properties?.[CDM_SPACE];
  if (!isRecord(space)) return {};
  const view = space[`${viewExternalId}/${CDM_VIEW_VERSION}`];
  return isRecord(view) ? view : {};
}

export function readString(props: PropertyBag, key: string): string | undefined {
  const value = props[key];
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

export function readNumber(props: PropertyBag, key: string): number | undefined {
  const value = props[key];
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

export function readDirectRelation(props: PropertyBag, key: string): InstanceRef | undefined {
  const value = props[key];
  if (!isRecord(value)) return undefined;
  const { space, externalId } = value;
  return typeof space === 'string' && typeof externalId === 'string' ? { space, externalId } : undefined;
}

export function toInstanceRef(instance: { space: string; externalId: string }): InstanceRef {
  return { space: instance.space, externalId: instance.externalId };
}
