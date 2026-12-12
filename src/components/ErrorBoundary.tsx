import React from 'react';

interface State {
    hasError: boolean;
    message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
    state: State = { hasError: false, message: '' };

    static getDerivedStateFromError(error: Error): State {
        return {
            hasError: true,
            message: error?.message || 'Erro inesperado ao renderizar a página.',
        };
    }

    componentDidCatch(error: Error) {
        console.error('[Central Regional ErrorBoundary]', error);
    }

    render() {
        if (this.state.hasError) {
            return (
                <div className="min-h-screen bg-surface flex items-center justify-center p-6">
                    <div className="cr-card max-w-md w-full p-7 text-center space-y-4">
                        <h1 className="font-headline text-xl font-bold text-slate-900">
                            Ops! Algo deu errado nesta tela
                        </h1>
                        <p className="text-xs text-slate-500 break-words">
                            {this.state.message}
                        </p>
                        <div className="flex gap-2 justify-center pt-2">
                            <button
                                type="button"
                                onClick={() => window.location.reload()}
                                className="rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-white hover:bg-brand-container"
                            >
                                Recarregar página
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    window.location.href = '/';
                                }}
                                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                            >
                                Ir ao início
                            </button>
                        </div>
                    </div>
                </div>
            );
        }
        return this.props.children;
    }
}
