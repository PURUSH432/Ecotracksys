import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected error occurred.',
    };
  }

  override componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Application ErrorBoundary caught error:', error, info);
  }

  override render() {
    if (this.state.hasError) {
      let friendlyMessage = 'Something went wrong while syncing with EcoTrack.';
      try {
        const parsed = JSON.parse(this.state.errorMessage) as {
          error?: string;
          operationType?: string;
        };
        if (parsed.error?.includes('Quota exceeded')) {
          friendlyMessage =
            'Daily Firestore free-tier quota exceeded. Quota resets tomorrow.';
        } else if (parsed.error) {
          friendlyMessage = `Sync error (${parsed.operationType || 'read'}): ${parsed.error}`;
        }
      } catch {
        friendlyMessage = this.state.errorMessage;
      }

      return (
        <div className="min-h-screen bg-surface text-on-surface flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-surface-container-lowest rounded-2xl p-6 shadow-md space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-error-container text-on-error-container flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[22px]">error</span>
              </div>
              <div>
                <h1 className="text-base font-bold text-on-surface">
                  Connection Notice
                </h1>
                <p className="text-xs text-on-surface-variant">
                  EcoTrack encountered a data sync issue
                </p>
              </div>
            </div>
            <p className="text-xs text-on-surface-variant bg-surface-container-low p-3 rounded-xl break-words">
              {friendlyMessage}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full h-11 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-surface-tint transition-colors cursor-pointer"
            >
              Reload EcoTrack
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
