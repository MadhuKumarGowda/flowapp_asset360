import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AppErrorBoundary } from './AppErrorBoundary';

describe(AppErrorBoundary.name, () => {
  let shouldThrow: boolean;

  beforeEach(() => {
    shouldThrow = true;
    // React logs caught render errors to the console; keep test output readable.
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders its children when nothing fails', () => {
    shouldThrow = false;

    render(
      <AppErrorBoundary>
        <MaybeBroken shouldThrow={() => shouldThrow} />
      </AppErrorBoundary>
    );

    expect(screen.getByText('All good')).toBeInTheDocument();
  });

  it('shows a recovery message with the error instead of a blank page', () => {
    render(
      <AppErrorBoundary>
        <MaybeBroken shouldThrow={() => shouldThrow} />
      </AppErrorBoundary>
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong');
    expect(screen.getByRole('alert')).toHaveTextContent('kaboom');
    expect(screen.queryByText('All good')).not.toBeInTheDocument();
  });

  it('recovers when the user retries and the problem is gone', async () => {
    render(
      <AppErrorBoundary>
        <MaybeBroken shouldThrow={() => shouldThrow} />
      </AppErrorBoundary>
    );
    shouldThrow = false;

    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(screen.getByText('All good')).toBeInTheDocument();
  });
});

function MaybeBroken({ shouldThrow }: { shouldThrow: () => boolean }) {
  if (shouldThrow()) throw new Error('kaboom');
  return <p>All good</p>;
}
