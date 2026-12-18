import { useEffect, useState } from 'react';
import {
    CheckCircle2,
    Clock3,
    GraduationCap,
    Loader2,
    RefreshCw,
    Search,
    ShieldBan,
    Trash2,
} from 'lucide-react';
import { CentralLayout } from '@/components/CentralLayout';
import { superAdminApi, type ProfessorAvulsoItem } from '@/lib/api';

type StatusFilter = 'todos' | 'pendente' | 'ativo' | 'bloqueado';

export function ProfessoresAvulsosPage() {
    const [items, setItems] = useState<ProfessorAvulsoItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [busyId, setBusyId] = useState<string | null>(null);
    const [statusFilter, setStatusFilter] = useState<StatusFilter>('todos');
    const [search, setSearch] = useState('');
    const [error, setError] = useState('');

    const loadData = async () => {
        setLoading(true);
        setError('');
        try {
            const res = await superAdminApi.getProfessoresAvulsos({
                status: statusFilter === 'todos' ? undefined : statusFilter,
                search: search.trim() || undefined,
            });
            setItems(res.data || []);
        } catch (err: any) {
            setError(err?.message || 'Erro ao carregar professores avulsos.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        void loadData();
    }, [statusFilter]);

    const handleStatus = async (userId: string, nextStatus: 'ativo' | 'bloqueado' | 'pendente') => {
        setBusyId(userId);
        setError('');
        try {
            await superAdminApi.updateProfessorAvulsoStatus(userId, nextStatus);
            await loadData();
        } catch (err: any) {
            setError(err?.message || 'Erro ao atualizar status do professor.');
        } finally {
            setBusyId(null);
        }
    };

    const handleDelete = async (prof: ProfessorAvulsoItem) => {
        if (!window.confirm(`Remover o cadastro de ${prof.nome} (${prof.email})?`)) return;
        setBusyId(prof.user_id);
        setError('');
        try {
            await superAdminApi.deleteProfessorAvulso(prof.user_id);
            await loadData();
        } catch (err: any) {
            setError(err?.message || 'Erro ao remover cadastro.');
        } finally {
            setBusyId(null);
        }
    };

    const pendentesCount = items.filter((i) => i.status === 'pendente').length;

    return (
        <CentralLayout
            title="Professores Avulsos"
            subtitle="Aprove ou bloqueie o acesso ao Portal do Professor (docentes sem vínculo escolar no Chamada Diária)."
            actions={
                <button
                    type="button"
                    onClick={() => void loadData()}
                    disabled={loading}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                    <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                    Atualizar
                </button>
            }
        >
            <div className="space-y-4">
                {/* Filtros */}
                <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex flex-wrap gap-1.5">
                        {(
                            [
                                { id: 'todos', label: 'Todos' },
                                { id: 'pendente', label: `Pendentes${pendentesCount > 0 ? ` (${pendentesCount})` : ''}` },
                                { id: 'ativo', label: 'Aprovados' },
                                { id: 'bloqueado', label: 'Bloqueados' },
                            ] as Array<{ id: StatusFilter; label: string }>
                        ).map((tab) => (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setStatusFilter(tab.id)}
                                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                                    statusFilter === tab.id
                                        ? 'bg-brand text-white'
                                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            void loadData();
                        }}
                        className="flex items-center gap-2"
                    >
                        <div className="relative">
                            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Buscar por nome ou e-mail..."
                                className="h-9 w-60 rounded-lg border border-slate-200 pl-8 pr-3 text-xs focus:border-brand focus:outline-none"
                            />
                        </div>
                        <button
                            type="submit"
                            className="h-9 rounded-lg bg-slate-900 px-3 text-xs font-semibold text-white hover:bg-slate-800"
                        >
                            Buscar
                        </button>
                    </form>
                </div>

                {error && (
                    <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
                        {error}
                    </div>
                )}

                {/* Lista */}
                <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
                    {loading ? (
                        <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500">
                            <Loader2 className="h-4 w-4 animate-spin" />
                            Carregando cadastros...
                        </div>
                    ) : items.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-12 text-center">
                            <GraduationCap className="mb-2 h-8 w-8 text-slate-300" />
                            <p className="text-sm font-semibold text-slate-700">
                                Nenhum professor encontrado
                            </p>
                            <p className="mt-0.5 text-xs text-slate-500">
                                Novos cadastros feitos na aba &ldquo;Sou Professor&rdquo; aparecerão aqui para aprovação.
                            </p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs">
                                <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                                    <tr>
                                        <th className="px-4 py-3 font-semibold">Professor</th>
                                        <th className="px-4 py-3 font-semibold">Status</th>
                                        <th className="px-4 py-3 font-semibold">Solicitado em</th>
                                        <th className="px-4 py-3 text-right font-semibold">Ações</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {items.map((prof) => {
                                        const isBusy = busyId === prof.user_id;
                                        return (
                                            <tr key={prof.id} className="hover:bg-slate-50/70">
                                                <td className="px-4 py-3">
                                                    <p className="font-semibold text-slate-900">{prof.nome}</p>
                                                    <p className="text-[11px] text-slate-500">{prof.email}</p>
                                                </td>
                                                <td className="px-4 py-3">
                                                    {prof.status === 'ativo' ? (
                                                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 font-semibold text-emerald-700">
                                                            <CheckCircle2 className="h-3 w-3" />
                                                            Aprovado
                                                        </span>
                                                    ) : prof.status === 'bloqueado' ? (
                                                        <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-0.5 font-semibold text-red-700">
                                                            <ShieldBan className="h-3 w-3" />
                                                            Bloqueado
                                                        </span>
                                                    ) : (
                                                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 font-semibold text-amber-800">
                                                            <Clock3 className="h-3 w-3" />
                                                            Pendente
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="px-4 py-3 text-slate-500">
                                                    {new Date(prof.criado_em).toLocaleString('pt-BR')}
                                                </td>
                                                <td className="px-4 py-3 text-right">
                                                    <div className="inline-flex items-center gap-1.5">
                                                        {prof.status !== 'ativo' && (
                                                            <button
                                                                type="button"
                                                                disabled={isBusy}
                                                                onClick={() => void handleStatus(prof.user_id, 'ativo')}
                                                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                                                            >
                                                                <CheckCircle2 className="h-3.5 w-3.5" />
                                                                Aprovar
                                                            </button>
                                                        )}
                                                        {prof.status !== 'bloqueado' && (
                                                            <button
                                                                type="button"
                                                                disabled={isBusy}
                                                                onClick={() => void handleStatus(prof.user_id, 'bloqueado')}
                                                                className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                                                            >
                                                                <ShieldBan className="h-3.5 w-3.5" />
                                                                Bloquear
                                                            </button>
                                                        )}
                                                        <button
                                                            type="button"
                                                            disabled={isBusy}
                                                            onClick={() => void handleDelete(prof)}
                                                            title="Remover cadastro"
                                                            className="inline-flex items-center rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                                                        >
                                                            <Trash2 className="h-3.5 w-3.5" />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
        </CentralLayout>
    );
}
