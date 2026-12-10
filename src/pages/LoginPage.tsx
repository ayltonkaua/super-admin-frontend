/**
 * Login Page — Central Regional - Chamada Diária
 * Suporta acesso de Super Admin e Gerentes Regionais (GRE / Rede).
 */

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { superAdminApi } from '@/lib/api';
import {
    AlertCircle,
    ArrowRight,
    BarChart3,
    Building2,
    Loader2,
    Lock,
    Mail,
    ShieldCheck,
} from 'lucide-react';

export function LoginPage() {
    const navigate = useNavigate();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setLoading(true);
        try {
            await superAdminApi.login(email, password);
            navigate('/');
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Erro ao autenticar');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-surface flex flex-col lg:flex-row">
            {/* Painel Institucional Esquerdo */}
            <section className="hidden lg:flex lg:w-[46%] relative overflow-hidden bg-gradient-to-br from-brand-dark via-brand to-brand-container text-white p-12 flex-col justify-between">
                <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-white/10 blur-3xl" />
                <div className="pointer-events-none absolute -left-20 -bottom-20 h-72 w-72 rounded-full bg-sky-300/15 blur-3xl" />

                <div className="relative z-10 flex items-center gap-3">
                    <div className="h-12 w-12 rounded-2xl bg-white p-2 shadow-md flex items-center justify-center">
                        <img
                            src="/pwa-192x192.png"
                            alt="Chamada Diária"
                            className="h-full w-full object-contain"
                        />
                    </div>
                    <div>
                        <p className="font-headline text-xl font-extrabold leading-tight">
                            Central Regional
                        </p>
                        <p className="text-xs text-white/75 font-medium">
                            Chamada Diária · Inteligência Educacional
                        </p>
                    </div>
                </div>

                <div className="relative z-10 space-y-6 max-w-md">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1 text-xs font-semibold text-sky-100 backdrop-blur-sm">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        Painel de Rede & Gerência Regional
                    </span>
                    <h1 className="font-headline text-4xl font-extrabold leading-tight tracking-tight">
                        Visão 360° da frequência, SIEPE e Busca Ativa em toda a sua rede.
                    </h1>
                    <p className="text-sm text-white/80 leading-relaxed">
                        Acompanhe indicadores de risco LDB (75%), Pé-de-Meia (80%), desempenho acadêmico por disciplina e efetividade das escolas em tempo real.
                    </p>

                    <div className="grid grid-cols-2 gap-3 pt-2">
                        <div className="rounded-xl bg-white/10 border border-white/15 p-3.5 backdrop-blur-sm">
                            <Building2 className="h-5 w-5 text-sky-200 mb-1.5" />
                            <p className="font-headline text-sm font-bold">Raio-X 360°</p>
                            <p className="text-[11px] text-white/75">
                                Turmas, SIEPE, Busca Ativa e Notas por unidade
                            </p>
                        </div>
                        <div className="rounded-xl bg-white/10 border border-white/15 p-3.5 backdrop-blur-sm">
                            <BarChart3 className="h-5 w-5 text-emerald-300 mb-1.5" />
                            <p className="font-headline text-sm font-bold">Dossiê Executivo</p>
                            <p className="text-[11px] text-white/75">
                                Relatórios em PDF e Excel prontos para gestão
                            </p>
                        </div>
                    </div>
                </div>

                <p className="relative z-10 text-xs text-white/65">
                    © {new Date().getFullYear()} Chamada Diária · Acesso restrito a gestores autorizados
                </p>
            </section>

            {/* Formulário Direito */}
            <section className="flex-1 flex items-center justify-center p-6 sm:p-10">
                <div className="w-full max-w-md space-y-6">
                    <div className="lg:hidden flex items-center gap-3">
                        <div className="h-11 w-11 rounded-xl border border-slate-200 bg-white p-1.5 shadow-sm">
                            <img
                                src="/pwa-192x192.png"
                                alt="Chamada Diária"
                                className="h-full w-full object-contain"
                            />
                        </div>
                        <div>
                            <p className="font-headline text-lg font-extrabold text-slate-900">
                                Central Regional
                            </p>
                            <p className="text-xs font-medium text-brand">Chamada Diária</p>
                        </div>
                    </div>

                    <div className="cr-card p-7 sm:p-8 space-y-6">
                        <div>
                            <h2 className="font-headline text-2xl font-bold text-slate-900">
                                Entrar na Central
                            </h2>
                            <p className="mt-1 text-sm text-slate-500">
                                Utilize sua conta de <strong>Gerência Regional</strong> ou{' '}
                                <strong>Super Admin</strong>.
                            </p>
                        </div>

                        {error && (
                            <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">
                                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                                <span>{error}</span>
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="space-y-1.5">
                                <label
                                    htmlFor="email"
                                    className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
                                >
                                    E-mail institucional
                                </label>
                                <div className="relative">
                                    <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                                    <input
                                        id="email"
                                        type="email"
                                        required
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        placeholder="gerencia@rede.gov.br"
                                        className="w-full h-11 rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm text-slate-900 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                                    />
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <label
                                    htmlFor="password"
                                    className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
                                >
                                    Senha
                                </label>
                                <div className="relative">
                                    <Lock className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                                    <input
                                        id="password"
                                        type="password"
                                        required
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        placeholder="••••••••"
                                        className="w-full h-11 rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm text-slate-900 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                                    />
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full h-11 rounded-xl bg-brand text-white font-semibold text-sm flex items-center justify-center gap-2 hover:bg-brand-container transition-colors disabled:opacity-60 shadow-sm"
                            >
                                {loading ? (
                                    <>
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                        Validando acesso...
                                    </>
                                ) : (
                                    <>
                                        Acessar Central Regional
                                        <ArrowRight className="h-4 w-4" />
                                    </>
                                )}
                            </button>
                        </form>
                    </div>
                </div>
            </section>
        </div>
    );
}
