/**
 * Dashboard Page - Super Admin
 */

import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { superAdminApi, DashboardStats, clearToken } from '@/lib/api';
import {
    Building2,
    Users,
    GraduationCap,
    BookOpen,
    Clock,
    AlertCircle,
    CheckCircle2,
    XCircle,
    LogOut,
    Shield,
} from 'lucide-react';

function StatCard({
    title,
    value,
    icon: Icon,
    color,
    subtitle,
}: {
    title: string;
    value: number;
    icon: React.ElementType;
    color: string;
    subtitle?: string;
}) {
    return (
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between">
                <div>
                    <p className="text-sm font-medium text-gray-500">{title}</p>
                    <p className="text-3xl font-bold text-gray-900 mt-1">{value}</p>
                    {subtitle && <p className="text-xs text-gray-400 mt-1">{subtitle}</p>}
                </div>
                <div className={`p-3 rounded-xl ${color}`}>
                    <Icon className="w-6 h-6 text-white" />
                </div>
            </div>
        </div>
    );
}

export function DashboardPage() {
    const navigate = useNavigate();
    const [stats, setStats] = useState<DashboardStats | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function fetch() {
            try {
                const data = await superAdminApi.getStats();
                setStats(data);
            } catch {
                navigate('/login');
            } finally {
                setLoading(false);
            }
        }
        fetch();
    }, [navigate]);

    const handleLogout = () => {
        clearToken();
        navigate('/login');
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-slate-50 flex items-center justify-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-violet-600" />
            </div>
        );
    }

    if (!stats) return null;

    return (
        <div className="min-h-screen bg-slate-50">
            {/* Header */}
            <header className="bg-white border-b sticky top-0 z-10">
                <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-violet-100 rounded-xl">
                            <Shield className="w-6 h-6 text-violet-600" />
                        </div>
                        <div>
                            <h1 className="font-bold text-xl text-gray-900">Super Admin</h1>
                            <p className="text-xs text-gray-500">ChamadaDiária</p>
                        </div>
                    </div>
                    <button
                        onClick={handleLogout}
                        className="flex items-center gap-2 text-gray-500 hover:text-gray-700 transition-colors"
                    >
                        <LogOut className="w-5 h-5" />
                        <span className="text-sm font-medium">Sair</span>
                    </button>
                </div>
            </header>

            {/* Content */}
            <main className="max-w-7xl mx-auto px-4 py-8">
                <h2 className="text-2xl font-bold text-gray-900 mb-6">Dashboard</h2>

                {/* Stats Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                    <StatCard
                        title="Total de Escolas"
                        value={stats.totalEscolas}
                        icon={Building2}
                        color="bg-blue-500"
                    />
                    <StatCard
                        title="Total de Alunos"
                        value={stats.totalAlunos}
                        icon={GraduationCap}
                        color="bg-emerald-500"
                    />
                    <StatCard
                        title="Total de Usuários"
                        value={stats.totalUsuarios}
                        icon={Users}
                        color="bg-violet-500"
                    />
                    <StatCard
                        title="Chamadas Hoje"
                        value={stats.chamadasHoje}
                        icon={Clock}
                        color="bg-amber-500"
                    />
                </div>

                {/* Schools Status */}
                <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 mb-8">
                    <h3 className="font-semibold text-gray-900 mb-4">Status das Escolas</h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <Link
                            to="/escolas?status=pendente"
                            className="flex items-center gap-4 p-4 bg-amber-50 rounded-xl hover:bg-amber-100 transition-colors"
                        >
                            <AlertCircle className="w-8 h-8 text-amber-600" />
                            <div>
                                <p className="text-2xl font-bold text-amber-700">
                                    {stats.escolasPendentes}
                                </p>
                                <p className="text-sm text-amber-600">Pendentes</p>
                            </div>
                        </Link>
                        <Link
                            to="/escolas?status=aprovada"
                            className="flex items-center gap-4 p-4 bg-emerald-50 rounded-xl hover:bg-emerald-100 transition-colors"
                        >
                            <CheckCircle2 className="w-8 h-8 text-emerald-600" />
                            <div>
                                <p className="text-2xl font-bold text-emerald-700">
                                    {stats.escolasAtivas}
                                </p>
                                <p className="text-sm text-emerald-600">Ativas</p>
                            </div>
                        </Link>
                        <Link
                            to="/escolas?status=rejeitada"
                            className="flex items-center gap-4 p-4 bg-red-50 rounded-xl hover:bg-red-100 transition-colors"
                        >
                            <XCircle className="w-8 h-8 text-red-600" />
                            <div>
                                <p className="text-2xl font-bold text-red-700">
                                    {stats.escolasRejeitadas}
                                </p>
                                <p className="text-sm text-red-600">Rejeitadas</p>
                            </div>
                        </Link>
                    </div>
                </div>

                {/* Turmas */}
                <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                    <div className="flex items-center gap-3">
                        <BookOpen className="w-6 h-6 text-violet-500" />
                        <div>
                            <p className="text-sm text-gray-500">Total de Turmas</p>
                            <p className="text-2xl font-bold text-gray-900">{stats.totalTurmas}</p>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}
