/**
 * Gerências Regionais Page — Central Regional - Chamada Diária (exclusivo Super Admin)
 *
 * Permite criar Gerências (GRE / Secretaria / Rede), vincular escolas e cadastrar/vincular
 * gestores regionais que farão login na Central Regional vendo apenas suas escolas.
 */

import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Building2,
    Check,
    Loader2,
    Network,
    Plus,
    Trash2,
    UserPlus,
    Users,
} from 'lucide-react';
import {
    superAdminApi,
    type Escola,
    type GerenciaItem,
} from '@/lib/api';
import { CentralLayout } from '@/components/CentralLayout';

export function GerenciasPage() {
    const navigate = useNavigate();
    const [gerencias, setGerencias] = useState<GerenciaItem[]>([]);
    const [todasEscolas, setTodasEscolas] = useState<Escola[]>([]);
    const [loading, setLoading] = useState(true);
    const [creating, setCreating] = useState(false);

    // Formulário Nova Gerência
    const [form, setForm] = useState({
        nome: '',
        sigla: '',
        municipio: '',
        uf: 'PE',
    });

    // Modal / painel inline de vinculação de escolas e gestores
    const [editingEscolasId, setEditingEscolasId] = useState<string | null>(null);
    const [selectedEscolaIds, setSelectedEscolaIds] = useState<string[]>([]);
    const [savingEscolas, setSavingEscolas] = useState(false);

    const [addingUserGerenciaId, setAddingUserGerenciaId] = useState<string | null>(null);
    const [userForm, setUserForm] = useState({
        nome: '',
        email: '',
        cargo: 'Gerente Regional',
        password: '',
    });
    const [savingUser, setSavingUser] = useState(false);
    const [feedback, setFeedback] = useState<string | null>(null);

    const loadAll = async () => {
        setLoading(true);
        try {
            const [gerList, escRes] = await Promise.all([
                superAdminApi.getGerencias(),
                superAdminApi.getEscolas({ limit: 200 }),
            ]);
            setGerencias(gerList);
            setTodasEscolas(escRes.escolas);
        } catch {
            navigate('/');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadAll();
    }, []);

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.nome.trim()) return;
        setCreating(true);
        setFeedback(null);
        try {
            await superAdminApi.createGerencia(form);
            setForm({ nome: '', sigla: '', municipio: '', uf: 'PE' });
            setFeedback('Gerência Regional criada com sucesso!');
            await loadAll();
        } catch (err) {
            alert(err instanceof Error ? err.message : 'Erro ao criar gerência');
        } finally {
            setCreating(false);
        }
    };

    const handleDeleteGerencia = async (g: GerenciaItem) => {
        if (!confirm(`Remover a gerência "${g.nome}"? Os gestores perderão acesso a este escopo.`)) return;
        await superAdminApi.deleteGerencia(g.id);
        await loadAll();
    };

    const openEditEscolas = (g: GerenciaItem) => {
        setEditingEscolasId(g.id);
        setSelectedEscolaIds(g.escolas.map((e) => e.id));
    };

    const toggleEscolaSelection = (escolaId: string) => {
        setSelectedEscolaIds((prev) =>
            prev.includes(escolaId) ? prev.filter((id) => id !== escolaId) : [...prev, escolaId]
        );
    };

    const handleSaveEscolas = async (gerenciaId: string) => {
        setSavingEscolas(true);
        try {
            await superAdminApi.setGerenciaEscolas(gerenciaId, selectedEscolaIds);
            setEditingEscolasId(null);
            setFeedback('Escolas vinculadas à gerência atualizadas!');
            await loadAll();
        } catch (err) {
            alert(err instanceof Error ? err.message : 'Erro ao vincular escolas');
        } finally {
            setSavingEscolas(false);
        }
    };

    const handleAddUsuario = async (e: React.FormEvent, gerenciaId: string) => {
        e.preventDefault();
        setSavingUser(true);
        setFeedback(null);
        try {
            const res = await superAdminApi.addGerenciaUsuario(gerenciaId, userForm);
            setUserForm({ nome: '', email: '', cargo: 'Gerente Regional', password: '' });
            setAddingUserGerenciaId(null);
            setFeedback(
                res.created
                    ? 'Conta criada e gerente regional vinculado! Ele já pode entrar na Central Regional.'
                    : 'Usuário existente vinculado à Gerência Regional com sucesso!'
            );
            await loadAll();
        } catch (err) {
            alert(err instanceof Error ? err.message : 'Erro ao vincular gerente');
        } finally {
            setSavingUser(false);
        }
    };

    const handleRemoveUsuario = async (gerenciaId: string, linkId: string) => {
        if (!confirm('Desvincular este gestor da Gerência?')) return;
        await superAdminApi.removeGerenciaUsuario(gerenciaId, linkId);
        await loadAll();
    };

    return (
        <CentralLayout
            title="Gerências Regionais (GRE / Redes)"
            subtitle="Organize escolas por Gerência Regional e conceda acesso de acompanhamento aos gestores"
        >
            <div className="space-y-6">
                {feedback && (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
                        {feedback}
                    </div>
                )}

                {/* Formulário de Nova Gerência */}
                <form onSubmit={handleCreate} className="cr-card p-5 space-y-4">
                    <div className="flex items-center gap-2.5">
                        <div className="p-2 rounded-xl bg-brand-soft text-brand">
                            <Network className="h-5 w-5" />
                        </div>
                        <div>
                            <h2 className="font-headline text-base font-bold text-slate-900">
                                Nova Gerência Regional
                            </h2>
                            <p className="text-xs text-slate-500">
                                Ex.: GRE Recife Norte, Secretaria Municipal de Educação, Rede Estadual Polo I
                            </p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                        <input
                            type="text"
                            required
                            placeholder="Nome da Gerência *"
                            value={form.nome}
                            onChange={(e) => setForm({ ...form, nome: e.target.value })}
                            className="lg:col-span-2 h-10 rounded-xl border border-slate-200 px-3.5 text-sm focus:border-brand focus:outline-none"
                        />
                        <input
                            type="text"
                            placeholder="Sigla (ex: GRE-RN)"
                            value={form.sigla}
                            onChange={(e) => setForm({ ...form, sigla: e.target.value })}
                            className="h-10 rounded-xl border border-slate-200 px-3.5 text-sm focus:border-brand focus:outline-none"
                        />
                        <input
                            type="text"
                            placeholder="Município / Região"
                            value={form.municipio}
                            onChange={(e) => setForm({ ...form, municipio: e.target.value })}
                            className="h-10 rounded-xl border border-slate-200 px-3.5 text-sm focus:border-brand focus:outline-none"
                        />
                        <div className="flex gap-2">
                            <input
                                type="text"
                                maxLength={2}
                                placeholder="UF"
                                value={form.uf}
                                onChange={(e) => setForm({ ...form, uf: e.target.value.toUpperCase() })}
                                className="w-16 h-10 rounded-xl border border-slate-200 px-3 text-center text-sm uppercase focus:border-brand focus:outline-none"
                            />
                            <button
                                type="submit"
                                disabled={creating}
                                className="flex-1 h-10 inline-flex items-center justify-center gap-1.5 rounded-xl bg-brand px-4 text-xs font-semibold text-white hover:bg-brand-container disabled:opacity-60"
                            >
                                {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                                Criar
                            </button>
                        </div>
                    </div>
                </form>

                {/* Lista de Gerências */}
                {loading ? (
                    <div className="flex justify-center py-16">
                        <Loader2 className="h-8 w-8 animate-spin text-brand" />
                    </div>
                ) : gerencias.length === 0 ? (
                    <div className="cr-card py-14 text-center text-slate-400">
                        <Network className="h-12 w-12 mx-auto mb-3 opacity-25" />
                        <p className="font-headline font-bold text-slate-700">
                            Nenhuma Gerência Regional cadastrada
                        </p>
                        <p className="text-xs mt-1">
                            Crie a primeira gerência acima para começar a delegar acesso regional por conjunto de escolas.
                        </p>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {gerencias.map((g) => (
                            <div key={g.id} className="cr-card p-5 space-y-5">
                                <div className="flex flex-wrap items-start justify-between gap-3">
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <h3 className="font-headline text-lg font-bold text-slate-900">
                                                {g.nome}
                                            </h3>
                                            {g.sigla && (
                                                <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-bold text-brand">
                                                    {g.sigla}
                                                </span>
                                            )}
                                        </div>
                                        <p className="text-xs text-slate-500 mt-0.5">
                                            {[g.municipio, g.uf].filter(Boolean).join(' / ') || 'Abrangência regional'} ·{' '}
                                            {g.escolas.length} escola(s) · {g.usuarios.length} gestor(es)
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={() => openEditEscolas(g)}
                                            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                                        >
                                            <Building2 className="h-3.5 w-3.5 text-brand" />
                                            Vincular Escolas
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setAddingUserGerenciaId(addingUserGerenciaId === g.id ? null : g.id)
                                            }
                                            className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-3 py-2 text-xs font-semibold text-white hover:bg-brand-container"
                                        >
                                            <UserPlus className="h-3.5 w-3.5" />
                                            Adicionar Gestor
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleDeleteGerencia(g)}
                                            className="p-2 rounded-xl border border-slate-200 text-slate-400 hover:bg-red-50 hover:text-red-600 hover:border-red-200"
                                            title="Remover gerência"
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </button>
                                    </div>
                                </div>

                                {/* Seleção de Escolas */}
                                {editingEscolasId === g.id && (
                                    <div className="rounded-xl border border-brand/20 bg-brand-soft/40 p-4 space-y-3">
                                        <p className="text-xs font-bold text-slate-800">
                                            Selecione as escolas que pertencem a {g.nome}:
                                        </p>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                                            {todasEscolas.map((esc) => {
                                                const checked = selectedEscolaIds.includes(esc.id);
                                                return (
                                                    <button
                                                        key={esc.id}
                                                        type="button"
                                                        onClick={() => toggleEscolaSelection(esc.id)}
                                                        className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-medium transition-colors ${
                                                            checked
                                                                ? 'border-brand bg-white text-brand font-semibold'
                                                                : 'border-slate-200 bg-white/70 text-slate-600'
                                                        }`}
                                                    >
                                                        <span
                                                            className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                                                                checked
                                                                    ? 'bg-brand border-brand text-white'
                                                                    : 'border-slate-300 bg-white'
                                                            }`}
                                                        >
                                                            {checked && <Check className="h-3 w-3" />}
                                                        </span>
                                                        <span className="truncate">{esc.nome}</span>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                        <div className="flex justify-end gap-2 pt-2">
                                            <button
                                                type="button"
                                                onClick={() => setEditingEscolasId(null)}
                                                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:bg-white"
                                            >
                                                Cancelar
                                            </button>
                                            <button
                                                type="button"
                                                disabled={savingEscolas}
                                                onClick={() => handleSaveEscolas(g.id)}
                                                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-brand text-xs font-semibold text-white hover:bg-brand-container"
                                            >
                                                {savingEscolas && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                                                Salvar Vínculos
                                            </button>
                                        </div>
                                    </div>
                                )}

                                {/* Formulário Adicionar Gestor Regional */}
                                {addingUserGerenciaId === g.id && (
                                    <form
                                        onSubmit={(e) => handleAddUsuario(e, g.id)}
                                        className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3"
                                    >
                                        <p className="text-xs font-bold text-slate-800">
                                            Vincular ou criar conta de Gestor Regional (acesso exclusivo às escolas desta Gerência)
                                        </p>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                                            <input
                                                type="text"
                                                required
                                                placeholder="Nome completo"
                                                value={userForm.nome}
                                                onChange={(e) => setUserForm({ ...userForm, nome: e.target.value })}
                                                className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs"
                                            />
                                            <input
                                                type="email"
                                                required
                                                placeholder="E-mail de acesso *"
                                                value={userForm.email}
                                                onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                                                className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs"
                                            />
                                            <input
                                                type="text"
                                                placeholder="Cargo (ex: Gerente GRE)"
                                                value={userForm.cargo}
                                                onChange={(e) => setUserForm({ ...userForm, cargo: e.target.value })}
                                                className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs"
                                            />
                                            <input
                                                type="password"
                                                placeholder="Senha (se conta nova)"
                                                value={userForm.password}
                                                onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                                                className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs"
                                            />
                                        </div>
                                        <div className="flex justify-end gap-2">
                                            <button
                                                type="button"
                                                onClick={() => setAddingUserGerenciaId(null)}
                                                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600"
                                            >
                                                Cancelar
                                            </button>
                                            <button
                                                type="submit"
                                                disabled={savingUser}
                                                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-brand text-xs font-semibold text-white"
                                            >
                                                {savingUser && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                                                Salvar Gestor
                                            </button>
                                        </div>
                                    </form>
                                )}

                                {/* Escolas + Gestores vinculados */}
                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                                    <div>
                                        <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400 mb-2 flex items-center gap-1.5">
                                            <Building2 className="h-3.5 w-3.5" /> Escolas Vinculadas ({g.escolas.length})
                                        </p>
                                        {g.escolas.length === 0 ? (
                                            <p className="text-xs text-slate-400">Nenhuma escola vinculada ainda.</p>
                                        ) : (
                                            <div className="flex flex-wrap gap-1.5">
                                                {g.escolas.map((esc) => (
                                                    <span
                                                        key={esc.id}
                                                        className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700"
                                                    >
                                                        {esc.nome}
                                                    </span>
                                                ))}
                                            </div>
                                        )}
                                    </div>

                                    <div>
                                        <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400 mb-2 flex items-center gap-1.5">
                                            <Users className="h-3.5 w-3.5" /> Gestores com Acesso ({g.usuarios.length})
                                        </p>
                                        {g.usuarios.length === 0 ? (
                                            <p className="text-xs text-slate-400">Nenhum gestor vinculado.</p>
                                        ) : (
                                            <div className="space-y-1.5">
                                                {g.usuarios.map((u) => (
                                                    <div
                                                        key={u.id}
                                                        className="flex items-center justify-between rounded-lg border border-slate-200/80 bg-slate-50/70 px-3 py-2 text-xs"
                                                    >
                                                        <div className="min-w-0">
                                                            <p className="font-semibold text-slate-800 truncate">
                                                                {u.nome || u.email}
                                                            </p>
                                                            <p className="text-[11px] text-slate-500 truncate">
                                                                {u.email} · {u.cargo}
                                                            </p>
                                                        </div>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleRemoveUsuario(g.id, u.id)}
                                                            className="p-1 text-slate-400 hover:text-red-600"
                                                            title="Desvincular gestor"
                                                        >
                                                            <Trash2 className="h-3.5 w-3.5" />
                                                        </button>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </CentralLayout>
    );
}
