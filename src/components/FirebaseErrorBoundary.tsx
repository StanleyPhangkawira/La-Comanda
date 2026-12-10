import React from 'react';
import { RefreshCw, ShieldAlert } from 'lucide-react';

interface FirebaseErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class FirebaseErrorBoundary extends React.Component<
  { children: React.ReactNode },
  FirebaseErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): FirebaseErrorBoundaryState {
    let friendly = error?.message || 'An unexpected error occurred.';
    if (friendly.startsWith('{') && friendly.includes('"operationType"')) {
      friendly = 'Cloud save sync ran into a permissions or connection issue.';
    }
    return { hasError: true, message: friendly };
  }

  componentDidCatch(error: Error): void {
    console.error('La Comanda boundary caught error:', error);
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="h-[100dvh] w-full bg-[#2A1824] flex items-center justify-center p-4">
        <div className="max-w-[380px] w-full cozy-slab-plum rounded-[22px] p-2">
          <div className="cozy-slab-cream rounded-[16px] p-5 text-[#2A1824] text-center space-y-3">
            <div className="w-11 h-11 mx-auto rounded-2xl bg-[#FCE8EC] text-[#9F1239] flex items-center justify-center">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <h2 className="font-display font-bold text-lg leading-tight">
              Kitchen Hiccup
            </h2>
            <p className="text-xs font-medium text-[#5C3D4B] leading-relaxed">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-b from-[#3FB093] to-[#216654] text-white font-display font-bold text-sm shadow-[0_4px_0_#144236] active:translate-y-[2px] inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Reload La Comanda</span>
            </button>
          </div>
        </div>
      </div>
    );
  }
}
