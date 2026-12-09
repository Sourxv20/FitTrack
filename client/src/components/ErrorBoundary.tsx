import React from "react";
import { AlertTriangle, RotateCcw, Home } from "lucide-react";

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: "" };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || "An unexpected interface error occurred."
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error("FitTrack ErrorBoundary caught:", error, info);
  }

  handleReload = (): void => {
    this.setState({ hasError: false, errorMessage: "" });
    window.location.reload();
  };

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <main className="min-h-screen bg-[#0A0E17] text-[#E8ECF4] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#0F1522] border border-white/10 rounded-xl p-6 space-y-4">
            <div className="w-10 h-10 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-400 flex items-center justify-center">
              <AlertTriangle size={20} strokeWidth={1.5} />
            </div>
            <div className="space-y-1">
              <h1 className="text-xl font-bold tracking-tight">Something went wrong</h1>
              <p className="text-sm text-[#9AA4B8] leading-relaxed">
                {this.state.errorMessage}
              </p>
            </div>
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={this.handleReload}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#C6FF3D] text-[#0A0E17] text-sm font-semibold cursor-pointer"
              >
                <RotateCcw size={16} strokeWidth={1.5} />
                Retry
              </button>
              <a
                href="/dashboard"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#151C2C] border border-white/10 text-[#E8ECF4] text-sm font-medium"
              >
                <Home size={16} strokeWidth={1.5} />
                Back to Dashboard
              </a>
            </div>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
