import { useAsset360ViewModel } from '../viewmodels/useAsset360ViewModel';

import { AssetPanel } from './AssetPanel';
import { AssetSearch } from './AssetSearch';

export function Asset360Page() {
  const { state } = useAsset360ViewModel();

  return (
    <main className="min-h-screen bg-muted/50 text-foreground">
      <section className="mx-auto flex w-full max-w-4xl flex-col gap-6 p-4 sm:p-8">
        <h1 className="text-2xl font-medium">Asset 360</h1>
        {state.asset ? <AssetPanel /> : <AssetSearch />}
      </section>
    </main>
  );
}
