import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  {children: React.ReactNode},
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = {hasError: false};

  static getDerivedStateFromError(): ErrorBoundaryState {
    return {hasError: true};
  }

  componentDidCatch(error: unknown): void {
    console.error('[TesteoYA] Uncaught UI error:', error);
  }

  private handleReload = (): void => {
    window.location.reload();
  };

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[var(--bg-canvas)] text-[var(--text-primary)] px-4">
          <div className="bento-surface rounded-2xl max-w-md w-full p-6 text-center">
            <h1 className="text-lg font-semibold tracking-tight mb-2">
              No se pudo cargar esta vista
            </h1>
            <p className="text-sm text-[var(--text-secondary)] mb-5">
              Ocurrió un error inesperado o se actualizó la versión de la app. Recarga la página para continuar.
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="btn-primary h-10 px-5 rounded-xl text-sm font-medium cursor-pointer"
            >
              Recargar página
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
