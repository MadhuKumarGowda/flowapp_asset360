import { Button } from '@cognite/aura/components/button';
import type { ComponentProps } from 'react';

import { cn } from '../lib/utils';

/** A full-width clickable list row built on the Aura ghost button. */
export function ListRowButton({ className, ...props }: ComponentProps<typeof Button>) {
  return <Button variant="ghost" className={cn('h-auto w-full justify-between py-3 text-left', className)} {...props} />;
}
