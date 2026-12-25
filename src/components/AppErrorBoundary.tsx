import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';
import { isChunkLoadError, tryReloadForChunkError } from '../utils/chunkReload';

interface AppErrorBoundaryProps {
  children: ReactNode;
  /** When this value changes (e.g. the route), a crashed boundary resets. */
  resetKey?: unknown;
  /** Compact in-page fallback (route level) vs full-screen (root level). */
  variant?: 'root' | 'route';
}

interface AppErrorBoundaryState {
  error: Error | null;
  reloading: boolean;
}

/**
 * App-level error boundary. Handles stale-chunk failures after a deploy with a
 * single guarded reload; any other crash (or a repeat chunk failure) shows a
 * recovery screen instead of a blank page. Uses plain links so it works even
 * when the router itself is what crashed.
 */
export default class AppErrorBoundary extends Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
  state: AppErrorBoundaryState = { error: null, reloading: false };

  static getDerivedStateFromError(error: Error): Partial<AppErrorBoundaryState> {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    if (isChunkLoadError(error) && tryReloadForChunkError()) {
      this.setState({ reloading: true });
      return;
    }
    console.error('[AppErrorBoundary]', error, info.componentStack);
  }

  componentDidUpdate(prevProps: AppErrorBoundaryProps): void {
    if (this.state.error && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ error: null, reloading: false });
    }
  }

  private handleRetry = (): void => {
    this.setState({ error: null, reloading: false });
  };

  private handleReload = (): void => {
    window.location.reload();
  };

  render(): ReactNode {
    const { error, reloading } = this.state;
    if (!error) return this.props.children;

    const isRoute = this.props.variant === 'route';
    const chunkError = isChunkLoadError(error);

    if (reloading) {
      return (
        <div role="status" aria-live="polite" className="flex items-center justify-center min-h-[40vh] text-sm font-semibold text-zinc-500">
          Updating to the latest version…
        </div>
      );
    }

    return (
      <div
        role="alert"
        className={`${isRoute ? 'min-h-[50vh]' : 'min-h-screen'} flex items-center justify-center px-4 py-12 text-left`}
      >
        <div className="w-full max-w-lg space-y-4 rounded-3xl border border-rose-200 dark:border-rose-900/40 bg-white dark:bg-zinc-900 p-6 sm:p-8 shadow-sm">
          <h1 className="text-xl font-black text-zinc-900 dark:text-white">
            {chunkError ? 'A new version of Toolique is available' : 'Something went wrong'}
          </h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {chunkError
              ? 'Part of this page could not be loaded, usually because the site was just updated or your connection dropped. Reloading normally fixes it.'
              : 'This page hit an unexpected error. Your data stays in your browser and nothing was sent anywhere. Try again, reload, or go back home.'}
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex items-center px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold cursor-pointer"
            >
              Reload page
            </button>
            {!chunkError && (
              <button
                type="button"
                onClick={this.handleRetry}
                className="inline-flex items-center px-4 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 text-sm font-semibold cursor-pointer"
              >
                Try again
              </button>
            )}
            <a
              href="/"
              className="inline-flex items-center px-4 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 text-sm font-semibold"
            >
              Go to home page
            </a>
          </div>
        </div>
      </div>
    );
  }
}
