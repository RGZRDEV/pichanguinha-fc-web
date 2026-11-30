import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string | null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: null,
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'Ocurrió un error inesperado al renderizar la aplicación.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary caught an unhandled error:', error, info.componentStack);
  }

  private handleReset = () => {
    this.setState({ hasError: false, errorMessage: null });
  };

  private handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="error-boundary-shell" role="alert">
          <div className="error-boundary-card">
            <span className="error-boundary-badge">Error de interfaz</span>
            <h1>Algo salió mal en Pichanguinha FC</h1>
            <p className="error-boundary-message">
              {this.state.errorMessage ??
                'Ocurrió un error inesperado. Puedes reintentar o recargar la página.'}
            </p>
            <div className="error-boundary-actions">
              <button type="button" className="retry-btn" onClick={this.handleReset}>
                Reintentar vista
              </button>
              <button
                type="button"
                className="retry-btn secondary"
                onClick={this.handleReload}
              >
                Recargar página
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
