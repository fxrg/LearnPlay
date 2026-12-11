import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('LearnPlay ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[100dvh] flex flex-col items-center justify-center p-6 text-center bg-bg text-text space-y-4">
          <h1 className="text-xl font-extrabold">Something went wrong</h1>
          <p className="text-sm text-muted max-w-sm">
            Your local courses and progress are safely stored on this device. Reload to recover.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="min-h-12 px-6 rounded-xl bg-primary text-white font-bold"
          >
            Reload
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
