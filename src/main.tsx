import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Erro inesperado ao carregar o jogo.',
    };
  }

  handleResetSave = () => {
    try {
      localStorage.removeItem('automestre_oficina_stand_save_v1');
    } catch {
      // ignore storage errors
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F4F5F7] text-[#12161E] flex items-center justify-center p-6">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-sm">
            <h1 className="font-display text-2xl font-bold text-slate-900">
              AutoMestre — Recuperação de Sessão
            </h1>
            <p className="text-sm text-slate-600">
              Ocorreu um problema ao carregar os dados guardados no navegador. Podes recarregar ou iniciar um novo jogo limpo.
            </p>
            <div className="text-xs font-mono text-red-700 bg-red-50 border border-red-200 rounded-lg p-3 break-words">
              {this.state.message}
            </div>
            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="flex-1 py-2.5 px-4 text-xs font-semibold rounded-lg border border-slate-300 text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                Recarregar Página
              </button>
              <button
                type="button"
                onClick={this.handleResetSave}
                className="flex-1 py-2.5 px-4 text-xs font-semibold rounded-lg bg-[#EA580C] text-white hover:bg-[#D44D08] cursor-pointer"
              >
                Limpar Save & Reiniciar
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>
);
