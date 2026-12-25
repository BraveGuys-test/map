import {Component, type ErrorInfo, type ReactNode} from 'react';
import {AlertTriangle} from 'lucide-react';
import {getDictionary} from '@/lib/i18n';
import {useAppStore} from '@/store/useAppStore';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public override state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message,
    };
  }

  public override componentDidCatch(_error: Error, _errorInfo: ErrorInfo): void {
    // Error is intentionally surfaced through the accessible fallback UI.
  }

  private handleReset = (): void => {
    this.setState({hasError: false, errorMessage: ''});
  };

  public override render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const locale = useAppStore.getState().locale;
    const dict = getDictionary(locale);

    return (
      <div
        role="alert"
        className="flex min-h-screen items-center justify-center bg-slate-50 px-6 py-12 text-slate-900 dark:bg-slate-950 dark:text-slate-100"
      >
        <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-8 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center gap-3 text-rose-700 dark:text-rose-400">
            <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
            <h1 className="text-lg font-semibold">{dict.errors.boundaryTitle}</h1>
          </div>
          <p className="mb-4 text-sm leading-7 text-slate-600 dark:text-slate-300">
            {dict.errors.boundaryMessage}
          </p>
          {this.state.errorMessage ? (
            <p
              dir="ltr"
              className="mb-6 rounded-lg bg-slate-100 px-3 py-2 font-mono text-xs text-slate-700 dark:bg-slate-800 dark:text-slate-300"
            >
              {this.state.errorMessage}
            </p>
          ) : null}
          <button
            type="button"
            onClick={this.handleReset}
            className="min-h-[40px] rounded-lg bg-cyan-800 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-cyan-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
          >
            {dict.errors.retry}
          </button>
        </div>
      </div>
    );
  }
}
