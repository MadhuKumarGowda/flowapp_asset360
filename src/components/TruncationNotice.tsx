import { LIST_LIMIT } from '../services/AssetDataService';

/** Tells the user a list was cut at the service limit. Renders nothing when the list is complete. */
export function TruncationNotice({ truncated }: { truncated: boolean }) {
  if (!truncated) return null;
  return (
    <p role="status" className="pt-2 text-sm text-muted-foreground">
      Showing the first {LIST_LIMIT} items. More exist for this asset.
    </p>
  );
}
