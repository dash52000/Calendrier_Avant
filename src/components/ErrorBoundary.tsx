import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  {children: React.ReactNode},
  ErrorBoundaryState
> {
  constructor(props: {children: React.ReactNode}) {
    super(props);
    this.state = {hasError: false};
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return {hasError: true};
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-dvh flex-col items-center justify-center bg-[#07120E] px-6 text-center text-[#F2F6F4]">
          <h1 className="font-display text-2xl font-semibold text-[#F6D28B]">
            Oups, un flocon s'est bloqué
          </h1>
          <p className="mt-2 max-w-sm text-sm text-[#B6C7BF]">
            Une erreur inattendue est survenue lors de la synchronisation.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 min-h-[44px] rounded-xl bg-[#D97736] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#c5672a]"
          >
            Recharger l'application
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
