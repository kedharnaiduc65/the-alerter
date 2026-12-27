import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, RotateCcw, Copy, Check } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
  copied: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    errorInfo: null,
    copied: false,
  };

  public static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Applet ErrorBoundary caught an unhandled exception:', error, errorInfo);
    this.setState({ errorInfo });
  }

  private handleResetCacheAndReload = () => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.clear();
      }
    } catch (e) {
      console.error('Failed to clear storage:', e);
    }
    window.location.reload();
  };

  private handleReload = () => {
    window.location.reload();
  };

  private handleCopyError = () => {
    const errorText = `${this.state.error?.toString()}\n\nStack:\n${this.state.error?.stack || ''}\n\nComponent Stack:\n${this.state.errorInfo?.componentStack || ''}`;
    navigator.clipboard?.writeText(errorText);
    this.setState({ copied: true });
    setTimeout(() => this.setState({ copied: false }), 2000);
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#eaf3f8] flex items-center justify-center p-4 text-slate-800">
          <div className="max-w-md w-full bg-white rounded-3xl p-6 shadow-xl border border-sky-200">
            <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mb-4 mx-auto">
              <AlertTriangle className="w-8 h-8" />
            </div>

            <div className="text-center mb-6">
              <span className="text-[10px] font-bold tracking-wider uppercase px-2 py-0.5 rounded-full bg-red-100 text-red-700">
                Application Safe Recovery
              </span>
              <h2 className="text-xl font-bold text-slate-900 mt-2">
                THE ALERTER Encountered an Issue
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                An unexpected condition occurred. You can safely reload the dashboard or reset cached data without losing device safety.
              </p>
            </div>

            {/* Error Message Box */}
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 mb-5 text-left">
              <div className="text-[11px] font-mono font-bold text-red-600 break-words">
                {this.state.error?.name}: {this.state.error?.message}
              </div>
              {this.state.errorInfo?.componentStack && (
                <details className="mt-2 text-[10px] text-slate-500 font-mono">
                  <summary className="cursor-pointer hover:text-slate-700 font-sans font-semibold">
                    View Component Stack
                  </summary>
                  <pre className="mt-1 whitespace-pre-wrap max-h-32 overflow-y-auto bg-white p-2 rounded border border-slate-200">
                    {this.state.errorInfo.componentStack}
                  </pre>
                </details>
              )}
            </div>

            {/* Action Buttons */}
            <div className="space-y-2.5">
              <button
                onClick={this.handleReload}
                className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-2xl shadow-md shadow-blue-500/20 flex items-center justify-center gap-2 transition-all active:scale-95 text-xs sm:text-sm"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Reload Application</span>
              </button>

              <button
                onClick={this.handleResetCacheAndReload}
                className="w-full py-2.5 px-4 bg-sky-50 hover:bg-sky-100 text-blue-700 font-bold rounded-2xl border border-sky-200 flex items-center justify-center gap-2 transition-all active:scale-95 text-xs"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reset Local Cache & Reload</span>
              </button>

              <button
                onClick={this.handleCopyError}
                className="w-full py-2 px-4 text-slate-500 hover:text-slate-700 font-semibold text-xs flex items-center justify-center gap-1.5"
              >
                {this.state.copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="text-emerald-700">Copied to clipboard</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Error Details</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
