/**
 * Escolas Page — Central Regional - Chamada Diária
 *
 * Lista escolas com indicadores rápidos (Freq. Mês, SIEPE, Risco LDB, Busca Ativa, Retrospectiva)
 * e controles administrativos para Super Admin.
 */

import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
    ArrowUpRight,
    BookOpen,
    Building2,
    Calendar,
    CheckCircle2,
    Loader2,
    Lock,
    Mail,
    Search,
    Sparkles,
    Trash2,
    Users,
    XCircle,
} from 'lucide-react';
import {
    getStoredUser,
    superAdminApi,
    type Escola,
} from '@/lib/api';
import { CentralLayout } from '@/components/CentralLayout';

function formatDate(dateStr?: string | null): string {
    if (!dateStr) return '—';
    const d = new Date(dateStr);
    return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString('pt-BR');
}

function formatDec(val: unknown): string {
    if (val === null || val === undefined || val === '') return '—';
    const n = Number(val);
    return Number.isFinite(n) ? n.toFixed(1).replace('.', ',') : '—';
}

export function EscolasPage() {
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const [escolas, setEscolas] = useState<Escola[]>([]);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState(searchParams.get('search') || '');
    const [actionLoading, setActionLoading] = useState<string | null>(null);
    const [globalRetroLoading, setGlobalRetroLoading] = useState(false);

    const user = getStoredUser();
    const isSuperAdmin = !user || user.role === 'super_admin';
    const status = searchParams.get('status') as 'pendente' | 'aprovada' | 'rejeitada' | null;

    const fetchEscolas = async () => {
        setLoading(true);
        try {
            const { escolas: data, total: t } = await superAdminApi.getEscolas({
                status: status || undefined,
                search: search || undefined,
                limit: 100,
            });
            setEscolas(Array.isArray(data) ? data : []);
            setTotal(Number(t) || 0);
        } catch {
            navigate('/login');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchEscolas();
    }, [status, navigate]);

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        fetchEscolas();
    };

    const handleFilter = (newStatus: string | null) => {
        const params = new URLSearchParams(searchParams);
        if (newStatus) params.set('status', newStatus);
        else params.delete('status');
        setSearchParams(params);
    };

    const handleAprovar = async (id: string) => {
        setActionLoading(id);
        try {
            await superAdminApi.aprovarEscola(id);
            await fetchEscolas();
        } finally {
            setActionLoading(null);
        }
    };

    const handleRejeitar = async (id: string) => {
        setActionLoading(id);
        try {
            await superAdminApi.rejeitarEscola(id);
            await fetchEscolas();
        } finally {
            setActionLoading(null);
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm('Tem certeza que deseja remover esta escola?')) return;
        setActionLoading(id);
        try {
            await superAdminApi.deleteEscola(id);
            await fetchEscolas();
        } catch (err) {
            alert(err instanceof Error ? err.message : 'Erro ao deletar');
        } finally {
            setActionLoading(null);
        }
    };

    const handleToggleRetrospectivaGlobal = async (liberada: boolean) => {
        const msg = liberada
            ? 'Liberar a Retrospectiva Escolar no Portal do Aluno para TODAS as escolas?'
            : 'Bloquear a Retrospectiva Escolar no Portal do Aluno para TODAS as escolas?';
        if (!confirm(msg)) return;
        setGlobalRetroLoading(true);
        try {
            await superAdminApi.setRetrospectivaGlobal(liberada);
            await fetchEscolas();
        } catch (err) {
            alert(err instanceof Error ? err.message : 'Erro ao atualizar retrospectiva global');
        } finally {
            setGlobalRetroLoading(false);
        }
    };

    const handleToggleRetrospectivaEscola = async (escola: Escola) => {
        setActionLoading(escola.id);
        try {
            await superAdminApi.setRetrospectivaEscola(escola.id, !escola.retrospectiva_liberada);
            await fetchEscolas();
        } catch (err) {
            alert(err instanceof Error ? err.message : 'Erro ao atualizar retrospectiva');
        } finally {
            setActionLoading(null);
        }
    };

    const statusBadge = {
        pendente: 'bg-amber-50 text-amber-800 border-amber-200',
        aprovada: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        rejeitada: 'bg-red-50 text-red-700 border-red-200',
    };

    return (
        <CentralLayout
            title="Gestão de Escolas"
            subtitle={`${total} unidade(s) escolar(es) monitoradas`}
        >
            <div className="space-y-5">
                {/* Controle Global da Retrospectiva (Super Admin) */}
                {isSuperAdmin && (
                    <div className="cr-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                            <div className="p-2.5 rounded-xl bg-brand-soft text-brand">
                                <Sparkles className="h-5 w-5" />
                            </div>
                            <div>
                                <h2 className="font-headline text-sm font-bold text-slate-900">
                                    Controle Manual da Retrospectiva (Portal do Aluno)
                                </h2>
                                <p className="text-xs text-slate-500">
                                    Libere ou bloqueie a Retrospectiva Escolar para toda a rede de uma vez, ou individualmente abaixo.
                                </p>
                            </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            <button
                                type="button"
                                disabled={globalRetroLoading}
                                onClick={() => handleToggleRetrospectivaGlobal(true)}
                                className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-container disabled:opacity-50"
                            >
                                {globalRetroLoading ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                    <Sparkles className="h-3.5 w-3.5" />
                                )}
                                Liberar Todas
                            </button>
                            <button
                                type="button"
                                disabled={globalRetroLoading}
                                onClick={() => handleToggleRetrospectivaGlobal(false)}
                                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                            >
                                <Lock className="h-3.5 w-3.5" />
                                Bloquear Todas
                            </button>
                        </div>
                    </div>
                )}

                {/* Busca e Filtros */}
                <div className="flex flex-col md:flex-row gap-3">
                    <form onSubmit={handleSearch} className="flex-1">
                        <div className="relative">
                            <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Buscar escola por nome ou e-mail..."
                                className="w-full h-10 rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                            />
                        </div>
                    </form>

                    <div className="flex gap-1 bg-white rounded-xl p-1 border border-slate-200/80">
                        {[
                            { key: null, label: 'Todas' },
                            { key: 'aprovada', label: 'Ativas' },
                            { key: 'pendente', label: 'Pendentes' },
                            { key: 'rejeitada', label: 'Rejeitadas' },
                        ].map((f) => (
                            <button
                                key={String(f.key)}
                                type="button"
                                onClick={() => handleFilter(f.key)}
                                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                                    status === f.key
                                        ? 'bg-brand text-white'
                                        : 'text-slate-600 hover:bg-slate-100'
                                }`}
                            >
                                {f.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Lista de Escolas */}
                {loading ? (
                    <div className="flex justify-center py-16">
                        <Loader2 className="h-8 w-8 animate-spin text-brand" />
                    </div>
                ) : escolas.length === 0 ? (
                    <div className="cr-card py-16 text-center text-slate-400">
                        <Building2 className="h-12 w-12 mx-auto mb-3 opacity-30" />
                        <p className="font-headline font-bold text-slate-700">Nenhuma escola encontrada</p>
                        <p className="text-xs mt-1">Ajuste os filtros ou a busca.</p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {escolas.map((escola) => (
                            <div key={escola.id} className="cr-card p-5 space-y-4 hover:border-brand/30 transition-colors">
                                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                                    <div className="min-w-0 space-y-1.5">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <h3 className="font-headline text-base font-bold text-slate-900">
                                                {escola.nome}
                                            </h3>
                                            <span className={`px-2.5 py-0.5 text-[11px] font-semibold rounded-full border ${statusBadge[escola.status] || 'bg-slate-100 text-slate-600 border-slate-200'}`}>
                                                {escola.status || 'ativa'}
                                            </span>
                                            <span
                                                className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-semibold rounded-full border ${
                                                    escola.retrospectiva_liberada
                                                        ? 'bg-brand-soft text-brand border-brand/20'
                                                        : 'bg-slate-50 text-slate-500 border-slate-200'
                                                }`}
                                            >
                                                {escola.retrospectiva_liberada ? (
                                                    <>
                                                        <Sparkles className="h-3 w-3" />
                                                        Retrospectiva liberada
                                                    </>
                                                ) : (
                                                    <>
                                                        <Lock className="h-3 w-3" />
                                                        Retrospectiva bloqueada
                                                    </>
                                                )}
                                            </span>
                                        </div>

                                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                                            <span className="inline-flex items-center gap-1">
                                                <Mail className="h-3.5 w-3.5 text-slate-400" />
                                                {escola.email}
                                            </span>
                                            <span className="inline-flex items-center gap-1">
                                                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                                                {formatDate(escola.criado_em)}
                                            </span>
                                            <span className="inline-flex items-center gap-1 font-mono">
                                                <Users className="h-3.5 w-3.5 text-slate-400" />
                                                {escola.totalAlunos || 0} alunos
                                            </span>
                                            <span className="inline-flex items-center gap-1 font-mono">
                                                <BookOpen className="h-3.5 w-3.5 text-slate-400" />
                                                {escola.totalTurmas || 0} turmas
                                            </span>
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2">
                                        <Link
                                            to={`/escolas/${escola.id}`}
                                            className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-container transition-colors"
                                        >
                                            Raio-X 360°
                                            <ArrowUpRight className="h-3.5 w-3.5" />
                                        </Link>

                                        <button
                                            type="button"
                                            onClick={() => handleToggleRetrospectivaEscola(escola)}
                                            disabled={actionLoading === escola.id}
                                            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold border transition-colors disabled:opacity-50 ${
                                                escola.retrospectiva_liberada
                                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                                                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                                            }`}
                                        >
                                            {escola.retrospectiva_liberada ? <Sparkles className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
                                            {escola.retrospectiva_liberada ? 'Bloquear Retro' : 'Liberar Retro'}
                                        </button>

                                        {isSuperAdmin && escola.status === 'pendente' && (
                                            <>
                                                <button
                                                    type="button"
                                                    onClick={() => handleAprovar(escola.id)}
                                                    disabled={actionLoading === escola.id}
                                                    className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                                                >
                                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                                    Aprovar
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleRejeitar(escola.id)}
                                                    disabled={actionLoading === escola.id}
                                                    className="inline-flex items-center gap-1 rounded-xl bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700"
                                                >
                                                    <XCircle className="h-3.5 w-3.5" />
                                                    Rejeitar
                                                </button>
                                            </>
                                        )}

                                        {isSuperAdmin && escola.status === 'rejeitada' && (
                                            <button
                                                type="button"
                                                onClick={() => handleAprovar(escola.id)}
                                                disabled={actionLoading === escola.id}
                                                className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                                            >
                                                <CheckCircle2 className="h-3.5 w-3.5" />
                                                Aprovar
                                            </button>
                                        )}

                                        {isSuperAdmin && (
                                            <button
                                                type="button"
                                                onClick={() => handleDelete(escola.id)}
                                                disabled={actionLoading === escola.id}
                                                className="p-2 rounded-xl border border-slate-200 text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600 transition-colors"
                                                title="Remover escola"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </button>
                                        )}
                                    </div>
                                </div>

                                {/* Mini Faixa de Saúde da Escola */}
                                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-3 border-t border-slate-100 text-xs">
                                    <MetricChip
                                        label="Freq. Mês"
                                        value={`${escola.percentualMes ?? 0}%`}
                                        alert={(escola.percentualMes ?? 0) > 0 && (escola.percentualMes ?? 0) < 75}
                                    />
                                    <MetricChip
                                        label="SIEPE Oficial"
                                        value={escola.percentualSiepe !== null && escola.percentualSiepe !== undefined ? `${escola.percentualSiepe}%` : '—'}
                                    />
                                    <MetricChip
                                        label="Risco LDB (<75%)"
                                        value={String(escola.alunosRiscoLdb ?? 0)}
                                        alert={(escola.alunosRiscoLdb ?? 0) > 0}
                                    />
                                    <MetricChip
                                        label="Busca Ativa"
                                        value={`${escola.casosBuscaAtivaAbertos ?? 0} abertos`}
                                    />
                                    <MetricChip
                                        label="Média Notas"
                                        value={formatDec(escola.mediaNotas)}
                                    />
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </CentralLayout>
    );
}

function MetricChip({ label, value, alert = false }: { label: string; value: string; alert?: boolean }) {
    return (
        <div className={`rounded-xl px-3 py-2 border ${alert ? 'bg-red-50/70 border-red-200/70' : 'bg-slate-50/80 border-slate-200/60'}`}>
            <span className="block text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                {label}
            </span>
            <span className={`font-mono text-sm font-bold tabular-nums ${alert ? 'text-red-700' : 'text-slate-900'}`}>
                {value}
            </span>
        </div>
    );
}
