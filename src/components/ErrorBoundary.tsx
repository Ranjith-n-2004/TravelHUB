import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let readable = error.message || 'An unexpected application error occurred.';
    try {
      const parsed = JSON.parse(error.message);
      if (parsed && parsed.error) {
        readable = `Action blocked (${parsed.operationType || 'operation'} on ${parsed.path || 'data'}): ${parsed.error}`;
      }
    } catch {
      // Plain error string
    }
    return { hasError: true, message: readable };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0A1D15] text-[#F6F0E4] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-[#10291F] border border-[#D4AF37]/30 rounded-2xl p-6 space-y-4 shadow-2xl">
            <h2 className="font-display text-lg font-bold text-[#F6F0E4]">Something interrupted your session</h2>
            <p className="text-sm text-[#D6CFC0] leading-relaxed">{this.state.message}</p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="px-4 py-2 text-xs font-bold bg-gradient-to-r from-[#D4AF37] via-[#DFBE58] to-[#C69B2E] text-[#0A1D15] rounded-xl hover:brightness-105 transition-all cursor-pointer"
            >
              Return to TravelHub
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
