/**
 * Escolas Page - Super Admin
 */

import { useState, useEffect } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { superAdminApi, Escola, clearToken } from '@/lib/api';
import {
    ArrowLeft,
    Building2,
    Search,
    CheckCircle2,
    XCircle,
    Trash2,
    Loader2,
    Users,
    BookOpen,
    Mail,
    Calendar,
    Shield,
    LogOut,
} from 'lucide-react';

function formatDate(dateStr: string): string {
    return new Date(dateStr).toLocaleDateString('pt-BR');
}

export function EscolasPage() {
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const [escolas, setEscolas] = useState<Escola[]>([]);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState(searchParams.get('search') || '');
    const [actionLoading, setActionLoading] = useState<string | null>(null);

    const status = searchParams.get('status') as 'pendente' | 'aprovada' | 'rejeitada' | null;

    const fetchEscolas = async () => {
        setLoading(true);
        try {
            const { escolas: data, total: t } = await superAdminApi.getEscolas({
                status: status || undefined,
                search: search || undefined,
            });
            setEscolas(data);
            setTotal(t);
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
        if (newStatus) {
            params.set('status', newStatus);
        } else {
            params.delete('status');
        }
        setSearchParams(params);
    };

    const handleAprovar = async (id: string) => {
        setActionLoading(id);
        try {
            await superAdminApi.aprovarEscola(id);
            await fetchEscolas();
        } catch (err) {
            console.error(err);
        } finally {
            setActionLoading(null);
        }
    };

    const handleRejeitar = async (id: string) => {
        setActionLoading(id);
        try {
            await superAdminApi.rejeitarEscola(id);
            await fetchEscolas();
        } catch (err) {
            console.error(err);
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

    const handleLogout = () => {
        clearToken();
        navigate('/login');
    };

    const statusColor = {
        pendente: 'bg-amber-100 text-amber-800 border-amber-200',
        aprovada: 'bg-emerald-100 text-emerald-800 border-emerald-200',
        rejeitada: 'bg-red-100 text-red-800 border-red-200',
    };

    return (
        <div className="min-h-screen bg-slate-50">
            {/* Header */}
            <header className="bg-white border-b sticky top-0 z-10">
                <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <Link to="/">
                            <button className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
                                <ArrowLeft className="w-5 h-5" />
                            </button>
                        </Link>
                        <div className="p-2 bg-violet-100 rounded-xl">
                            <Shield className="w-6 h-6 text-violet-600" />
                        </div>
                        <div>
                            <h1 className="font-bold text-xl text-gray-900">Gestão de Escolas</h1>
                            <p className="text-xs text-gray-500">{total} escolas encontradas</p>
                        </div>
                    </div>
                    <button
                        onClick={handleLogout}
                        className="flex items-center gap-2 text-gray-500 hover:text-gray-700 transition-colors"
                    >
                        <LogOut className="w-5 h-5" />
                    </button>
                </div>
            </header>

            {/* Content */}
            <main className="max-w-7xl mx-auto px-4 py-6">
                {/* Filters */}
                <div className="flex flex-col md:flex-row gap-4 mb-6">
                    <form onSubmit={handleSearch} className="flex-1">
                        <div className="relative">
                            <Search className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Buscar por nome ou email..."
                                className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500"
                            />
                        </div>
                    </form>
                    <div className="flex gap-2">
                        <button
                            onClick={() => handleFilter(null)}
                            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${!status ? 'bg-violet-600 text-white' : 'bg-white text-gray-600 border'
                                }`}
                        >
                            Todas
                        </button>
                        <button
                            onClick={() => handleFilter('pendente')}
                            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${status === 'pendente'
                                ? 'bg-amber-600 text-white'
                                : 'bg-white text-gray-600 border'
                                }`}
                        >
                            Pendentes
                        </button>
                        <button
                            onClick={() => handleFilter('aprovada')}
                            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${status === 'aprovada'
                                ? 'bg-emerald-600 text-white'
                                : 'bg-white text-gray-600 border'
                                }`}
                        >
                            Ativas
                        </button>
                        <button
                            onClick={() => handleFilter('rejeitada')}
                            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${status === 'rejeitada'
                                ? 'bg-red-600 text-white'
                                : 'bg-white text-gray-600 border'
                                }`}
                        >
                            Rejeitadas
                        </button>
                    </div>
                </div>

                {/* List */}
                {loading ? (
                    <div className="flex justify-center py-12">
                        <Loader2 className="w-8 h-8 animate-spin text-violet-600" />
                    </div>
                ) : escolas.length === 0 ? (
                    <div className="text-center py-12 text-gray-500">
                        <Building2 className="w-12 h-12 mx-auto mb-3 opacity-30" />
                        <p>Nenhuma escola encontrada</p>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {escolas.map((escola) => (
                            <div
                                key={escola.id}
                                className="bg-white rounded-xl p-5 shadow-sm border border-gray-100 hover:shadow-md transition-shadow"
                            >
                                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                                    <div className="flex-1">
                                        <div className="flex items-center gap-3 mb-2">
                                            <h3 className="font-semibold text-lg text-gray-900">
                                                {escola.nome}
                                            </h3>
                                            <span
                                                className={`px-2 py-0.5 text-xs font-medium rounded-full border ${statusColor[escola.status]}`}
                                            >
                                                {escola.status}
                                            </span>
                                        </div>
                                        <div className="flex flex-wrap gap-4 text-sm text-gray-500">
                                            <span className="flex items-center gap-1">
                                                <Mail className="w-4 h-4" />
                                                {escola.email}
                                            </span>
                                            <span className="flex items-center gap-1">
                                                <Calendar className="w-4 h-4" />
                                                {formatDate(escola.criado_em)}
                                            </span>
                                            <span className="flex items-center gap-1">
                                                <Users className="w-4 h-4" />
                                                {escola.totalAlunos || 0} alunos
                                            </span>
                                            <span className="flex items-center gap-1">
                                                <BookOpen className="w-4 h-4" />
                                                {escola.totalTurmas || 0} turmas
                                            </span>
                                        </div>
                                    </div>
                                    <div className="flex gap-2">
                                        {escola.status === 'pendente' && (
                                            <>
                                                <button
                                                    onClick={() => handleAprovar(escola.id)}
                                                    disabled={actionLoading === escola.id}
                                                    className="flex items-center gap-1 px-3 py-2 bg-emerald-600 text-white text-sm font-medium rounded-lg hover:bg-emerald-700 disabled:opacity-50 transition-colors"
                                                >
                                                    {actionLoading === escola.id ? (
                                                        <Loader2 className="w-4 h-4 animate-spin" />
                                                    ) : (
                                                        <CheckCircle2 className="w-4 h-4" />
                                                    )}
                                                    Aprovar
                                                </button>
                                                <button
                                                    onClick={() => handleRejeitar(escola.id)}
                                                    disabled={actionLoading === escola.id}
                                                    className="flex items-center gap-1 px-3 py-2 bg-red-600 text-white text-sm font-medium rounded-lg hover:bg-red-700 disabled:opacity-50 transition-colors"
                                                >
                                                    <XCircle className="w-4 h-4" />
                                                    Rejeitar
                                                </button>
                                            </>
                                        )}
                                        {escola.status === 'rejeitada' && (
                                            <button
                                                onClick={() => handleAprovar(escola.id)}
                                                disabled={actionLoading === escola.id}
                                                className="flex items-center gap-1 px-3 py-2 bg-emerald-600 text-white text-sm font-medium rounded-lg hover:bg-emerald-700 disabled:opacity-50 transition-colors"
                                            >
                                                <CheckCircle2 className="w-4 h-4" />
                                                Aprovar
                                            </button>
                                        )}
                                        <button
                                            onClick={() => handleDelete(escola.id)}
                                            disabled={actionLoading === escola.id}
                                            className="flex items-center gap-1 px-3 py-2 bg-gray-100 text-gray-600 text-sm font-medium rounded-lg hover:bg-gray-200 disabled:opacity-50 transition-colors"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </main>
        </div>
    );
}
