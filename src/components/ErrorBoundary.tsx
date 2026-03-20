import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCcw, ShieldAlert, Database, User } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export default class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
  }

  private parseErrorInfo(message: string) {
    try {
      return JSON.parse(message);
    } catch {
      return null;
    }
  }

  public render() {
    if (this.state.hasError) {
      const errorInfo = this.state.error ? this.parseErrorInfo(this.state.error.message) : null;
      const isFirestoreError = errorInfo && errorInfo.operationType;

      return (
        <div className="min-h-screen flex items-center justify-center bg-[#0d0e10] p-4">
          <div className="max-w-xl w-full bg-[#1a1b1e] border border-white/10 rounded-2xl p-8 text-center">
            <div className="inline-flex p-3 bg-rose-500/10 rounded-2xl mb-4">
              {isFirestoreError ? <ShieldAlert className="w-10 h-10 text-rose-500" /> : <AlertTriangle className="w-10 h-10 text-rose-500" />}
            </div>
            <h2 className="text-2xl font-bold text-white mb-2 italic serif">
              {isFirestoreError ? 'Permission Denied' : 'Something went wrong'}
            </h2>
            <p className="text-gray-400 mb-6 text-sm">
              {isFirestoreError 
                ? 'The application encountered a security restriction while accessing data.' 
                : 'An unexpected error occurred. This might be due to a network issue or a configuration error.'}
            </p>
            
            {isFirestoreError && (
              <div className="bg-rose-500/5 border border-rose-500/20 p-6 rounded-xl text-left mb-6 space-y-4">
                <div className="flex items-start gap-3">
                  <Database className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-mono uppercase tracking-widest text-rose-300/50 mb-1">Operation</p>
                    <p className="text-sm text-rose-100 font-medium capitalize">{errorInfo.operationType} on {errorInfo.path || 'unknown path'}</p>
                  </div>
                </div>
                
                <div className="flex items-start gap-3">
                  <User className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-mono uppercase tracking-widest text-rose-300/50 mb-1">User Context</p>
                    <p className="text-sm text-rose-100 font-medium">
                      {errorInfo.authInfo.userId ? `Authenticated as ${errorInfo.authInfo.email || errorInfo.authInfo.userId}` : 'Unauthenticated User'}
                    </p>
                    {errorInfo.authInfo.userId && !errorInfo.authInfo.emailVerified && (
                      <p className="text-xs text-amber-400 mt-1 italic">Email not verified</p>
                    )}
                  </div>
                </div>

                <div className="pt-4 border-t border-rose-500/10">
                  <p className="text-xs font-mono uppercase tracking-widest text-rose-300/50 mb-2">Raw Error</p>
                  <pre className="text-[10px] font-mono text-rose-200/70 overflow-x-auto whitespace-pre-wrap">
                    {errorInfo.error}
                  </pre>
                </div>
              </div>
            )}

            {!isFirestoreError && this.state.error && (
              <pre className="bg-rose-500/5 border border-rose-500/20 p-4 rounded-lg text-xs font-mono text-rose-200 overflow-x-auto mb-6 text-left max-h-40">
                {this.state.error.message}
              </pre>
            )}

            <button
              onClick={() => window.location.reload()}
              className="flex items-center justify-center gap-2 w-full bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-3 rounded-xl font-bold transition-all shadow-lg shadow-emerald-600/20"
            >
              <RefreshCcw className="w-4 h-4" />
              Reload Application
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
