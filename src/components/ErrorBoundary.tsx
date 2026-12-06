import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
  details: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '', details: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let message = 'Something went wrong while loading the application.';
    let details = error?.message || '';

    try {
      const parsed = JSON.parse(details);
      if (parsed && parsed.error && parsed.operationType) {
        message = `Database access error during ${parsed.operationType} on ${parsed.path || 'unknown path'}.`;
        details = parsed.error;
      }
    } catch {
      // Plain error message
    }

    return {
      hasError: true,
      message,
      details,
    };
  }

  componentDidCatch(error: Error) {
    console.error('Application ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[100svh] flex items-center justify-center bg-[#f8f9fb] text-[#111827] p-6">
          <div className="max-w-lg w-full bg-white border border-[#e5e7eb] rounded-xl p-6 shadow-sm space-y-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#b91c1c]">
                Application Recovery
              </p>
              <h1 className="text-xl font-semibold tracking-tight">
                {this.state.message}
              </h1>
            </div>
            {this.state.details && (
              <p className="text-sm text-[#4b5563] bg-[#f9fafb] border border-[#e5e7eb] rounded-lg p-3 font-mono break-words">
                {this.state.details}
              </p>
            )}
            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 py-2 text-sm font-medium bg-[#111827] text-white rounded-lg hover:bg-[#1f2937] transition-colors cursor-pointer"
              >
                Reload Application
              </button>
              <button
                type="button"
                onClick={() => {
                  window.history.pushState({}, '', '/');
                  window.location.reload();
                }}
                className="px-4 py-2 text-sm font-medium border border-[#d1d5db] text-[#374151] rounded-lg hover:bg-[#f3f4f6] transition-colors cursor-pointer"
              >
                Return to Home
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
