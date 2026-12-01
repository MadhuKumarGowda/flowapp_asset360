import { Alert, AlertDescription } from '@cognite/aura/components/alert';
import { Button } from '@cognite/aura/components/button';
import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';

type AppErrorBoundaryProps = { children: ReactNode };
type AppErrorBoundaryState = { error: Error | null };

/** Catches render errors so a failure in one view shows a recovery message instead of a blank page. */
export class AppErrorBoundary extends Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
  state: AppErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Asset 360 failed to render', error, info.componentStack);
  }

  render(): ReactNode {
    if (!this.state.error) return this.props.children;

    return (
      <main className="mx-auto flex min-h-screen w-full max-w-lg flex-col justify-center gap-4 p-4 sm:p-8">
        <Alert variant="error" role="alert">
          <AlertDescription>
            <div className="flex flex-col gap-3">
              <span>Something went wrong: {this.state.error.message}</span>
              <Button variant="outline" size="sm" className="self-start" onClick={() => this.setState({ error: null })}>
                Try again
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      </main>
    );
  }
}
