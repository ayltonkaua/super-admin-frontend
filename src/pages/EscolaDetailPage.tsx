/**
 * Raio-X 360° da Escola — Central Regional - Chamada Diária
 *
 * Dossiê completo em 6 Abas:
 * 1. Visão Geral (KPIs, Tendência 30d, Aderência hoje, Controle Retrospectiva, Dossiê PDF/Excel)
 * 2. Turmas & Chamada (Freq. Local × SIEPE, Adesão hoje, Risco LDB por turma)
 * 3. Risco & Busca Ativa (Funil de recuperação, Barreiras, Lista pesquisável de alunos em risco LDB/Pé-de-Meia)
 * 4. Desempenho SIEPE (Média geral, Taxa aprovação, Evolução trimestral, Disciplinas críticas)
 * 5. Atestados & Programas Sociais (Bolsa Família, Pé-de-Meia e risco <80%, Transporte, Passe Livre)
 * 6. Operação & Equipe (WhatsApp Bot 30d, Logs de sincronização SIEPE, Equipe por perfil)
 */

import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
    Area,
    AreaChart,
    CartesianGrid,
    ReferenceLine,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import {
    Activity,
    ArrowLeft,
    BookOpen,
    Building2,
    CheckCircle2,
    FileDown,
    FileSpreadsheet,
    FileText,
    GraduationCap,
    HeartHandshake,
    Layers,
    Loader2,
    Lock,
    RefreshCw,
    Search,
    Settings2,
    ShieldAlert,
    Sparkles,
    Users,
    Wifi,
    WifiOff,
} from 'lucide-react';
import { superAdminApi, type EscolaDashboard } from '@/lib/api';
import { CentralLayout } from '@/components/CentralLayout';
import { exportEscola360Excel, exportEscola360Pdf } from '@/lib/exportReports';

type TabKey = 'geral' | 'turmas' | 'risco' | 'desempenho' | 'social' | 'operacao';

const TABS: { key: TabKey; label: string; icon: React.ElementType }[] = [
    { key: 'geral', label: 'Visão Geral', icon: Activity },
    { key: 'turmas', label: 'Turmas & Chamada', icon: Layers },
    { key: 'risco', label: 'Risco & Busca Ativa', icon: ShieldAlert },
    { key: 'desempenho', label: 'Desempenho SIEPE', icon: BookOpen },
    { key: 'social', label: 'Atestados & Social', icon: HeartHandshake },
    { key: 'operacao', label: 'Operação & Equipe', icon: Settings2 },
];

function getFreqBadge(pct: number | null) {
    if (pct === null) return 'bg-slate-100 text-slate-500';
    if (pct >= 85) return 'bg-emerald-50 text-emerald-700';
    if (pct >= 75) return 'bg-sky-50 text-sky-700';
    return 'bg-red-50 text-red-700';
}

export function EscolaDetailPage() {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const [dashboard, setDashboard] = useState<EscolaDashboard | null>(null);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<TabKey>('geral');
    const [togglingRetro, setTogglingRetro] = useState(false);
    const [exportingPdf, setExportingPdf] = useState(false);
    const [riskSearch, setRiskSearch] = useState('');
    const [riskFilter, setRiskFilter] = useState<'todos' | 'ldb' | 'pedemeia'>('todos');

    useEffect(() => {
        if (!id) return;
        async function load() {
            setLoading(true);
            try {
                const data = await superAdminApi.getEscolaDashboard(id!);
                setDashboard(data);
            } catch {
                navigate('/escolas');
            } finally {
                setLoading(false);
            }
        }
        load();
    }, [id, navigate]);

    const handleToggleRetrospectiva = async () => {
        if (!id || !dashboard || togglingRetro) return;
        const nextValue = !Boolean(dashboard.escola.retrospectiva_liberada);
        setTogglingRetro(true);
        try {
            await superAdminApi.setRetrospectivaEscola(id, nextValue);
            setDashboard({
                ...dashboard,
                escola: { ...dashboard.escola, retrospectiva_liberada: nextValue },
            });
        } catch (err) {
            alert(err instanceof Error ? err.message : 'Erro ao alterar retrospectiva');
        } finally {
            setTogglingRetro(false);
        }
    };

    const handleExportPdf = async () => {
        if (!dashboard || exportingPdf) return;
        setExportingPdf(true);
        try {
            await exportEscola360Pdf(dashboard);
        } finally {
            setExportingPdf(false);
        }
    };

    const filteredRiskStudents = useMemo(() => {
        if (!dashboard || !Array.isArray(dashboard.alunosRisco)) return [];
        const q = riskSearch.trim().toLowerCase();
        return dashboard.alunosRisco.filter((a) => {
            if (riskFilter === 'ldb' && !a.risco_ldb) return false;
            if (riskFilter === 'pedemeia' && !a.risco_pe_de_meia) return false;
            if (q && !a.aluno_nome.toLowerCase().includes(q) && !a.turma_nome.toLowerCase().includes(q)) {
                return false;
            }
            return true;
        });
    }, [dashboard, riskSearch, riskFilter]);

    if (loading || !dashboard) {
        return (
            <CentralLayout title="Raio-X 360° da Escola" subtitle="Carregando dossiê completo...">
                <div className="flex flex-col items-center justify-center py-24 gap-3 text-slate-500">
                    <Loader2 className="h-8 w-8 animate-spin text-brand" />
                    <p className="text-sm font-medium">Consolidando Chamada, SIEPE, Busca Ativa e Notas...</p>
                </div>
            </CentralLayout>
        );
    }

    const escola = dashboard.escola;
    const rawStats = (dashboard.stats || {}) as Partial<EscolaDashboard['stats']>;
    const stats: EscolaDashboard['stats'] = {
        totalAlunos: rawStats.totalAlunos ?? 0,
        totalTurmas: rawStats.totalTurmas ?? 0,
        totalDisciplinas: rawStats.totalDisciplinas ?? 0,
        totalUsuarios: rawStats.totalUsuarios ?? 0,
        anoLetivoAtivo: rawStats.anoLetivoAtivo ?? null,
        turmasComChamadaHoje: rawStats.turmasComChamadaHoje ?? 0,
        taxaAdesaoHoje: rawStats.taxaAdesaoHoje ?? 0,
        alunosRiscoLdb: rawStats.alunosRiscoLdb ?? 0,
        mediaSiepe: rawStats.mediaSiepe ?? null,
    };
    const rawFreq = (dashboard.frequencia || {}) as Partial<EscolaDashboard['frequencia']>;
    const frequencia: EscolaDashboard['frequencia'] = {
        percentualMes: rawFreq.percentualMes ?? 0,
        presencasMes: rawFreq.presencasMes ?? 0,
        justificadasMes: rawFreq.justificadasMes ?? 0,
        faltasMes: rawFreq.faltasMes ?? 0,
        percentualHoje: rawFreq.percentualHoje ?? 0,
        presencasHoje: rawFreq.presencasHoje ?? 0,
        justificadasHoje: rawFreq.justificadasHoje ?? 0,
        faltasHoje: rawFreq.faltasHoje ?? 0,
    };
    const turmasFrequencia = Array.isArray(dashboard.turmasFrequencia) ? dashboard.turmasFrequencia : [];
    const tendencia30dias = Array.isArray(dashboard.tendencia30dias) ? dashboard.tendencia30dias : [];
    const rawBa = (dashboard.buscaAtiva || {}) as Partial<EscolaDashboard['buscaAtiva']>;
    const buscaAtiva: EscolaDashboard['buscaAtiva'] = {
        total: rawBa.total ?? 0,
        abertos: rawBa.abertos ?? 0,
        emAcompanhamento: rawBa.emAcompanhamento ?? 0,
        recuperados: rawBa.recuperados ?? 0,
        fechados: rawBa.fechados ?? 0,
        criticosSemContato: rawBa.criticosSemContato ?? 0,
        taxaRecuperacao: rawBa.taxaRecuperacao ?? 0,
        barreiras: Array.isArray(rawBa.barreiras) ? rawBa.barreiras : [],
        casosRecentes: Array.isArray(rawBa.casosRecentes) ? rawBa.casosRecentes : [],
    };
    const rawDes = (dashboard.desempenho || {}) as Partial<EscolaDashboard['desempenho']>;
    const desempenho: EscolaDashboard['desempenho'] = {
        mediaGeral: rawDes.mediaGeral ?? null,
        totalNotas: rawDes.totalNotas ?? 0,
        taxaAprovacao: rawDes.taxaAprovacao ?? null,
        disciplinas: Array.isArray(rawDes.disciplinas) ? rawDes.disciplinas : [],
        evolucaoTrimestres: Array.isArray(rawDes.evolucaoTrimestres) ? rawDes.evolucaoTrimestres : [],
    };
    const rawAt = (dashboard.atestados || {}) as Partial<EscolaDashboard['atestados']>;
    const atestados: EscolaDashboard['atestados'] = {
        total: rawAt.total ?? 0,
        aprovados: rawAt.aprovados ?? 0,
        pendentes: rawAt.pendentes ?? 0,
        rejeitados: rawAt.rejeitados ?? 0,
    };
    const rawProg = (dashboard.programasSociais || {}) as Partial<EscolaDashboard['programasSociais']>;
    const programasSociais: EscolaDashboard['programasSociais'] = {
        bolsaFamilia: rawProg.bolsaFamilia ?? 0,
        peDeMeia: rawProg.peDeMeia ?? 0,
        peDeMeiaEmRisco: rawProg.peDeMeiaEmRisco ?? 0,
        transporteEscolar: rawProg.transporteEscolar ?? 0,
        passeLivre: rawProg.passeLivre ?? 0,
    };
    const rawW = (dashboard.operacao?.whatsbot || {}) as Partial<EscolaDashboard['operacao']['whatsbot']>;
    const rawS = (dashboard.operacao?.siepe || {}) as Partial<EscolaDashboard['operacao']['siepe']>;
    const operacao: EscolaDashboard['operacao'] = {
        whatsbot: {
            configurado: rawW.configurado ?? false,
            autoFaltaDiaria: rawW.autoFaltaDiaria ?? false,
            envios30d: rawW.envios30d ?? 0,
            erros30d: rawW.erros30d ?? 0,
            justificativas30d: rawW.justificativas30d ?? 0,
            atendimentos30d: rawW.atendimentos30d ?? 0,
        },
        siepe: {
            ultimaSync: rawS.ultimaSync ?? null,
            turmasSincronizadas: rawS.turmasSincronizadas ?? 0,
            alunosComMapa: rawS.alunosComMapa ?? 0,
            logsRecentes: Array.isArray(rawS.logsRecentes) ? rawS.logsRecentes : [],
        },
        equipePorPerfil: Array.isArray(dashboard.operacao?.equipePorPerfil)
            ? dashboard.operacao.equipePorPerfil
            : [],
    };
    const mediaGeralNum =
        desempenho.mediaGeral !== null && desempenho.mediaGeral !== undefined && Number.isFinite(Number(desempenho.mediaGeral))
            ? Number(desempenho.mediaGeral)
            : null;

    return (
        <CentralLayout
            title={escola.nome}
            subtitle={`${escola.email} · ${stats.anoLetivoAtivo || 'Ano letivo ativo'} · ${stats.totalAlunos} alunos em ${stats.totalTurmas} turmas`}
            actions={
                <>
                    <button
                        type="button"
                        onClick={() => navigate('/escolas')}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Voltar
                    </button>
                    <button
                        type="button"
                        onClick={handleToggleRetrospectiva}
                        disabled={togglingRetro}
                        className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                            escola.retrospectiva_liberada
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                : 'border-slate-200 bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                    >
                        {togglingRetro ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : escola.retrospectiva_liberada ? (
                            <Sparkles className="h-3.5 w-3.5" />
                        ) : (
                            <Lock className="h-3.5 w-3.5" />
                        )}
                        Retro: {escola.retrospectiva_liberada ? 'Liberada' : 'Bloqueada'}
                    </button>
                    <button
                        type="button"
                        onClick={() => exportEscola360Excel(dashboard)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                        <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
                        CSV Risco
                    </button>
                    <button
                        type="button"
                        onClick={handleExportPdf}
                        disabled={exportingPdf}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-container disabled:opacity-60"
                    >
                        {exportingPdf ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                            <FileDown className="h-4 w-4" />
                        )}
                        Dossiê PDF
                    </button>
                </>
            }
        >
            <div className="space-y-6">
                {/* Navegação das 6 Abas */}
                <div className="flex gap-1.5 overflow-x-auto pb-1">
                    {TABS.map((tab) => {
                        const active = activeTab === tab.key;
                        return (
                            <button
                                key={tab.key}
                                type="button"
                                onClick={() => setActiveTab(tab.key)}
                                className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-semibold transition-all ${
                                    active
                                        ? 'bg-brand text-white shadow-sm'
                                        : 'bg-white border border-slate-200/80 text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                                }`}
                            >
                                <tab.icon className="h-4 w-4" />
                                {tab.label}
                            </button>
                        );
                    })}
                </div>

                {/* ABA 1 — VISÃO GERAL */}
                {activeTab === 'geral' && (
                    <div className="space-y-6">
                        <div className="grid grid-cols-2 lg:grid-cols-6 gap-3.5">
                            <MiniKpi
                                label="Freq. Hoje"
                                value={`${frequencia.percentualHoje}%`}
                                sub={`Adesão ${stats.taxaAdesaoHoje}% (${stats.turmasComChamadaHoje}/${stats.totalTurmas})`}
                                tone={frequencia.percentualHoje >= 75 ? 'emerald' : 'amber'}
                            />
                            <MiniKpi
                                label="Freq. Mês"
                                value={`${frequencia.percentualMes}%`}
                                sub={`${frequencia.presencasMes}P · ${frequencia.justificadasMes}FJ · ${frequencia.faltasMes}F`}
                                tone={frequencia.percentualMes >= 75 ? 'brand' : 'red'}
                            />
                            <MiniKpi
                                label="SIEPE Oficial"
                                value={stats.mediaSiepe !== null ? `${stats.mediaSiepe}%` : '—'}
                                sub={`${operacao.siepe.alunosComMapa} mapas sincronizados`}
                                tone="brand"
                            />
                            <MiniKpi
                                label="Risco LDB (<75%)"
                                value={String(stats.alunosRiscoLdb)}
                                sub={`${programasSociais.peDeMeiaEmRisco} Pé-de-Meia <80%`}
                                tone={stats.alunosRiscoLdb > 0 ? 'red' : 'emerald'}
                            />
                            <MiniKpi
                                label="Busca Ativa"
                                value={`${buscaAtiva.abertos + buscaAtiva.emAcompanhamento}`}
                                sub={`${buscaAtiva.taxaRecuperacao}% recuperados`}
                                tone="amber"
                            />
                            <MiniKpi
                                label="Média Notas"
                                value={
                                    mediaGeralNum !== null
                                        ? mediaGeralNum.toFixed(1).replace('.', ',')
                                        : '—'
                                }
                                sub={
                                    desempenho.taxaAprovacao !== null
                                        ? `${desempenho.taxaAprovacao}% ≥ 6,0`
                                        : 'Sem notas'
                                }
                                tone="emerald"
                            />
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                            <div className="lg:col-span-2 cr-card p-6">
                                <h3 className="font-headline text-base font-bold text-slate-900">
                                    Evolução da Frequência — Últimos 30 dias
                                </h3>
                                <p className="text-xs text-slate-500 mb-4">
                                    Linha tracejada indica a meta mínima LDB (75%)
                                </p>
                                {tendencia30dias.length > 0 ? (
                                    <ResponsiveContainer width="100%" height={260}>
                                        <AreaChart data={tendencia30dias} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                            <defs>
                                                <linearGradient id="esc30Grad" x1="0" y1="0" x2="0" y2="1">
                                                    <stop offset="5%" stopColor="#004687" stopOpacity={0.28} />
                                                    <stop offset="95%" stopColor="#004687" stopOpacity={0} />
                                                </linearGradient>
                                            </defs>
                                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                            <XAxis dataKey="label" tick={{ fill: '#64748b', fontSize: 10 }} tickLine={false} axisLine={false} />
                                            <YAxis domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 11 }} tickLine={false} axisLine={false} tickFormatter={(v) => `${v}%`} />
                                            <ReferenceLine y={75} stroke="#dc2626" strokeDasharray="4 4" />
                                            <Tooltip formatter={(v: any) => [`${v}%`, 'Frequência']} />
                                            <Area type="monotone" dataKey="percentual" stroke="#004687" strokeWidth={2.5} fill="url(#esc30Grad)" />
                                        </AreaChart>
                                    </ResponsiveContainer>
                                ) : (
                                    <p className="py-20 text-center text-xs text-slate-400">
                                        Sem registros de presença nos últimos 30 dias.
                                    </p>
                                )}
                            </div>

                            <div className="cr-card p-6 space-y-4">
                                <h3 className="font-headline text-base font-bold text-slate-900">
                                    Saúde Operacional
                                </h3>
                                <div className="space-y-2.5 text-xs">
                                    <InfoRow
                                        label="Status da Escola"
                                        value={escola.status.toUpperCase()}
                                    />
                                    <InfoRow
                                        label="Turmas c/ Chamada Hoje"
                                        value={`${stats.turmasComChamadaHoje} / ${stats.totalTurmas}`}
                                    />
                                    <InfoRow
                                        label="Turmas Vinculadas SIEPE"
                                        value={`${operacao.siepe.turmasSincronizadas} / ${stats.totalTurmas}`}
                                    />
                                    <InfoRow
                                        label="WhatsApp Bot"
                                        value={operacao.whatsbot.configurado ? 'Ativo' : 'Inativo'}
                                    />
                                    <InfoRow
                                        label="Atestados Pendentes"
                                        value={String(atestados.pendentes)}
                                    />
                                    <InfoRow
                                        label="Críticos s/ 1º Contato"
                                        value={String(buscaAtiva.criticosSemContato)}
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* ABA 2 — TURMAS & CHAMADA */}
                {activeTab === 'turmas' && (
                    <div className="cr-card overflow-hidden">
                        <div className="p-5 border-b border-slate-100">
                            <h3 className="font-headline text-base font-bold text-slate-900">
                                Turmas da Unidade ({turmasFrequencia.length})
                            </h3>
                            <p className="text-xs text-slate-500">
                                Ordenadas da menor para a maior frequência mensal para facilitar a atuação da gerência
                            </p>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead className="bg-slate-50/80 border-b border-slate-100">
                                    <tr>
                                        <th className="px-5 py-3 text-left text-[11px] font-bold uppercase text-slate-500">Turma</th>
                                        <th className="px-4 py-3 text-center text-[11px] font-bold uppercase text-slate-500">Turno</th>
                                        <th className="px-4 py-3 text-center text-[11px] font-bold uppercase text-slate-500">Alunos</th>
                                        <th className="px-4 py-3 text-center text-[11px] font-bold uppercase text-slate-500">Freq. Mês</th>
                                        <th className="px-4 py-3 text-center text-[11px] font-bold uppercase text-slate-500">SIEPE Oficial</th>
                                        <th className="px-4 py-3 text-center text-[11px] font-bold uppercase text-slate-500">Risco LDB</th>
                                        <th className="px-4 py-3 text-center text-[11px] font-bold uppercase text-slate-500">Chamada Hoje</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {turmasFrequencia.map((t) => (
                                        <tr key={t.turma_id} className="hover:bg-slate-50/70">
                                            <td className="px-5 py-3.5 font-semibold text-slate-900">{t.turma_nome}</td>
                                            <td className="px-4 py-3.5 text-center text-xs text-slate-600 capitalize">{t.turno || '—'}</td>
                                            <td className="px-4 py-3.5 text-center font-mono text-xs text-slate-700">{t.total_alunos}</td>
                                            <td className="px-4 py-3.5 text-center">
                                                <span className={`inline-flex rounded-full px-2.5 py-0.5 font-mono text-xs font-bold ${getFreqBadge(t.percentual_frequencia)}`}>
                                                    {t.percentual_frequencia}%
                                                </span>
                                            </td>
                                            <td className="px-4 py-3.5 text-center">
                                                <span className={`inline-flex rounded-full px-2.5 py-0.5 font-mono text-xs font-bold ${getFreqBadge(t.percentual_siepe)}`}>
                                                    {t.percentual_siepe !== null ? `${t.percentual_siepe}%` : '—'}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3.5 text-center font-mono text-xs font-bold text-red-600">
                                                {t.alunos_risco_ldb}
                                            </td>
                                            <td className="px-4 py-3.5 text-center">
                                                {t.chamada_hoje ? (
                                                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                                                        <CheckCircle2 className="h-3.5 w-3.5" /> Realizada
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                                                        Pendente
                                                    </span>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* ABA 3 — RISCO & BUSCA ATIVA */}
                {activeTab === 'risco' && (
                    <div className="space-y-6">
                        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
                            <MiniKpi label="Total Casos" value={String(buscaAtiva.total)} sub="Histórico escola" tone="brand" />
                            <MiniKpi label="Abertos" value={String(buscaAtiva.abertos)} sub="Aguardando ação" tone="amber" />
                            <MiniKpi label="Em Acomp." value={String(buscaAtiva.emAcompanhamento)} sub="Monitoramento" tone="brand" />
                            <MiniKpi label="Recuperados" value={String(buscaAtiva.recuperados)} sub={`Taxa: ${buscaAtiva.taxaRecuperacao}%`} tone="emerald" />
                            <MiniKpi label="Críticos s/ Contato" value={String(buscaAtiva.criticosSemContato)} sub="Prioridade máxima" tone={buscaAtiva.criticosSemContato > 0 ? 'red' : 'emerald'} />
                        </div>

                        {buscaAtiva.barreiras.length > 0 && (
                            <div className="cr-card p-5">
                                <h3 className="font-headline text-sm font-bold text-slate-900 mb-3">
                                    Principais Barreiras de Evasão na Escola
                                </h3>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                    {buscaAtiva.barreiras.map((b) => (
                                        <div key={b.barreira} className="rounded-xl bg-slate-50 border border-slate-200/80 px-3.5 py-2.5 flex items-center justify-between">
                                            <span className="text-xs font-semibold text-slate-700 truncate pr-2">{b.barreira}</span>
                                            <span className="font-mono text-xs font-bold text-brand">{b.quantidade}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        <div className="cr-card overflow-hidden">
                            <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <div>
                                    <h3 className="font-headline text-base font-bold text-slate-900">
                                        Estudantes em Alerta ({filteredRiskStudents.length})
                                    </h3>
                                    <p className="text-xs text-slate-500">
                                        Cruzamento automático de Frequência Local, SIEPE Oficial, LDB (&lt;75%) e Pé-de-Meia (&lt;80%)
                                    </p>
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <div className="relative">
                                        <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-2.5" />
                                        <input
                                            type="text"
                                            value={riskSearch}
                                            onChange={(e) => setRiskSearch(e.target.value)}
                                            placeholder="Buscar aluno ou turma..."
                                            className="h-9 rounded-xl border border-slate-200 pl-8 pr-3 text-xs focus:border-brand focus:outline-none"
                                        />
                                    </div>
                                    {(['todos', 'ldb', 'pedemeia'] as const).map((f) => (
                                        <button
                                            key={f}
                                            type="button"
                                            onClick={() => setRiskFilter(f)}
                                            className={`h-9 px-3 rounded-xl text-xs font-semibold transition-colors ${
                                                riskFilter === f
                                                    ? 'bg-brand text-white'
                                                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                            }`}
                                        >
                                            {f === 'todos' ? 'Todos' : f === 'ldb' ? 'Risco LDB' : 'Pé-de-Meia'}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                    <thead className="bg-slate-50/80 border-b border-slate-100">
                                        <tr>
                                            <th className="px-5 py-3 text-left text-[11px] font-bold uppercase text-slate-500">Estudante</th>
                                            <th className="px-4 py-3 text-left text-[11px] font-bold uppercase text-slate-500">Turma</th>
                                            <th className="px-4 py-3 text-center text-[11px] font-bold uppercase text-slate-500">Freq. Mês</th>
                                            <th className="px-4 py-3 text-center text-[11px] font-bold uppercase text-slate-500">SIEPE</th>
                                            <th className="px-4 py-3 text-center text-[11px] font-bold uppercase text-slate-500">Faltas Mês</th>
                                            <th className="px-4 py-3 text-center text-[11px] font-bold uppercase text-slate-500">Alertas</th>
                                            <th className="px-4 py-3 text-center text-[11px] font-bold uppercase text-slate-500">Busca Ativa</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {filteredRiskStudents.map((a) => (
                                            <tr key={a.aluno_id} className="hover:bg-red-50/30">
                                                <td className="px-5 py-3">
                                                    <p className="font-semibold text-slate-900 text-xs sm:text-sm">{a.aluno_nome}</p>
                                                    {a.matricula && <p className="font-mono text-[10px] text-slate-400">Mat. {a.matricula}</p>}
                                                </td>
                                                <td className="px-4 py-3 text-xs text-slate-600">{a.turma_nome}</td>
                                                <td className="px-4 py-3 text-center font-mono text-xs font-bold">
                                                    {a.percentual_local_mes !== null ? `${a.percentual_local_mes}%` : '—'}
                                                </td>
                                                <td className="px-4 py-3 text-center">
                                                    <span className={`inline-flex rounded-full px-2 py-0.5 font-mono text-xs font-bold ${getFreqBadge(a.percentual_siepe)}`}>
                                                        {a.percentual_siepe !== null ? `${a.percentual_siepe}%` : '—'}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-3 text-center font-mono text-xs font-bold text-red-600">
                                                    {a.faltas_nj_mes}
                                                </td>
                                                <td className="px-4 py-3 text-center">
                                                    <div className="flex flex-wrap justify-center gap-1">
                                                        {a.risco_ldb && (
                                                            <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-700">
                                                                LDB &lt;75%
                                                            </span>
                                                        )}
                                                        {a.risco_pe_de_meia && (
                                                            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                                                                Pé-de-Meia
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3 text-center">
                                                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 capitalize">
                                                        {a.busca_ativa_status || 'Sem caso'}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                        {filteredRiskStudents.length === 0 && (
                                            <tr>
                                                <td colSpan={7} className="px-6 py-10 text-center text-xs text-slate-400">
                                                    Nenhum estudante encontrado com este filtro.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                )}

                {/* ABA 4 — DESEMPENHO SIEPE */}
                {activeTab === 'desempenho' && (
                    <div className="space-y-6">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            <MiniKpi
                                label="Média Geral da Escola"
                                value={mediaGeralNum !== null ? mediaGeralNum.toFixed(2).replace('.', ',') : '—'}
                                sub={`${(desempenho.totalNotas ?? 0).toLocaleString('pt-BR')} notas lançadas`}
                                tone="brand"
                            />
                            <MiniKpi
                                label="Taxa na Média (≥ 6,0)"
                                value={desempenho.taxaAprovacao !== null ? `${desempenho.taxaAprovacao}%` : '—'}
                                sub="Avaliações por disciplina/aluno"
                                tone="emerald"
                            />
                            <MiniKpi
                                label="Trimestres Consolidados"
                                value={String(desempenho.evolucaoTrimestres.length)}
                                sub={desempenho.evolucaoTrimestres.map((t) => `${t.label}: ${Number(t.media || 0).toFixed(1)}`).join(' · ') || 'Aguardando notas'}
                                tone="brand"
                            />
                        </div>

                        <div className="cr-card overflow-hidden">
                            <div className="p-5 border-b border-slate-100">
                                <h3 className="font-headline text-base font-bold text-slate-900">
                                    Ranking de Disciplinas (Menor para Maior Média)
                                </h3>
                                <p className="text-xs text-slate-500">
                                    Identifica rapidamente componentes curriculares que demandam reforço pedagógico
                                </p>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                    <thead className="bg-slate-50/80 border-b border-slate-100">
                                        <tr>
                                            <th className="px-5 py-3 text-left text-[11px] font-bold uppercase text-slate-500">Disciplina</th>
                                            <th className="px-4 py-3 text-center text-[11px] font-bold uppercase text-slate-500">Componente</th>
                                            <th className="px-4 py-3 text-center text-[11px] font-bold uppercase text-slate-500">Média</th>
                                            <th className="px-4 py-3 text-center text-[11px] font-bold uppercase text-slate-500">Alunos &lt; 6,0</th>
                                            <th className="px-4 py-3 text-center text-[11px] font-bold uppercase text-slate-500">% Abaixo da Média</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {desempenho.disciplinas.map((d) => (
                                            <tr key={d.disciplina} className="hover:bg-slate-50/70">
                                                <td className="px-5 py-3 font-semibold text-slate-900">{d.disciplina}</td>
                                                <td className="px-4 py-3 text-center uppercase text-[11px] font-semibold text-slate-500">
                                                    {d.tipoComponente}
                                                </td>
                                                <td className="px-4 py-3 text-center">
                                                    <span className={`inline-flex rounded-full px-2.5 py-0.5 font-mono text-xs font-bold ${Number(d.media) >= 6 ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
                                                        {Number.isFinite(Number(d.media)) ? Number(d.media).toFixed(1).replace('.', ',') : '—'}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-3 text-center font-mono text-xs text-slate-700">
                                                    {d.alunosAbaixo6} / {d.totalAlunos}
                                                </td>
                                                <td className="px-4 py-3 text-center font-mono text-xs font-bold text-amber-700">
                                                    {d.percentualAbaixo6}%
                                                </td>
                                            </tr>
                                        ))}
                                        {desempenho.disciplinas.length === 0 && (
                                            <tr>
                                                <td colSpan={5} className="px-6 py-10 text-center text-xs text-slate-400">
                                                    Nenhuma nota importada/lançada para esta escola ainda.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                )}

                {/* ABA 5 — ATESTADOS & PROGRAMAS SOCIAIS */}
                {activeTab === 'social' && (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                        <div className="cr-card p-6 space-y-4">
                            <div className="flex items-center gap-2.5">
                                <div className="p-2 rounded-xl bg-amber-50 text-amber-700">
                                    <FileText className="h-5 w-5" />
                                </div>
                                <div>
                                    <h3 className="font-headline text-base font-bold text-slate-900">
                                        Atestados Médicos
                                    </h3>
                                    <p className="text-xs text-slate-500">Fluxo de justificativas da unidade</p>
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <InfoBox label="Total Registrados" value={String(atestados.total)} />
                                <InfoBox label="Aprovados" value={String(atestados.aprovados)} tone="emerald" />
                                <InfoBox label="Pendentes de Análise" value={String(atestados.pendentes)} tone="amber" />
                                <InfoBox label="Rejeitados" value={String(atestados.rejeitados)} tone="red" />
                            </div>
                        </div>

                        <div className="cr-card p-6 space-y-4">
                            <div className="flex items-center gap-2.5">
                                <div className="p-2 rounded-xl bg-brand-soft text-brand">
                                    <GraduationCap className="h-5 w-5" />
                                </div>
                                <div>
                                    <h3 className="font-headline text-base font-bold text-slate-900">
                                        Programas Sociais & Permanência
                                    </h3>
                                    <p className="text-xs text-slate-500">Perfil socioeconômico dos alunos ativos</p>
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <InfoBox label="Pé-de-Meia" value={String(programasSociais.peDeMeia)} tone="brand" />
                                <InfoBox
                                    label="Pé-de-Meia em Risco (<80%)"
                                    value={String(programasSociais.peDeMeiaEmRisco)}
                                    tone={programasSociais.peDeMeiaEmRisco > 0 ? 'red' : 'emerald'}
                                />
                                <InfoBox label="Bolsa Família" value={String(programasSociais.bolsaFamilia)} />
                                <InfoBox label="Transporte Escolar" value={String(programasSociais.transporteEscolar)} />
                                <InfoBox label="Passe Livre" value={String(programasSociais.passeLivre)} />
                            </div>
                        </div>
                    </div>
                )}

                {/* ABA 6 — OPERAÇÃO, INTEGRAÇÕES & EQUIPE */}
                {activeTab === 'operacao' && (
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                        {/* WhatsApp Bot */}
                        <div className="cr-card p-6 space-y-4">
                            <div className="flex items-center justify-between">
                                <h3 className="font-headline text-base font-bold text-slate-900">WhatsApp Bot</h3>
                                <span
                                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                        operacao.whatsbot.configurado
                                            ? 'bg-emerald-50 text-emerald-700'
                                            : 'bg-slate-100 text-slate-500'
                                    }`}
                                >
                                    {operacao.whatsbot.configurado ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
                                    {operacao.whatsbot.configurado ? 'Ativo' : 'Inativo'}
                                </span>
                            </div>
                            <div className="space-y-2 text-xs">
                                <InfoRow label="Alerta diário automático" value={operacao.whatsbot.autoFaltaDiaria ? 'Ligado' : 'Desligado'} />
                                <InfoRow label="Mensagens enviadas (30d)" value={String(operacao.whatsbot.envios30d)} />
                                <InfoRow label="Erros de envio (30d)" value={String(operacao.whatsbot.erros30d)} />
                                <InfoRow label="Justificativas recebidas (30d)" value={String(operacao.whatsbot.justificativas30d)} />
                                <InfoRow label="Atendimentos abertos (30d)" value={String(operacao.whatsbot.atendimentos30d)} />
                            </div>
                        </div>

                        {/* Sincronização SIEPE */}
                        <div className="cr-card p-6 space-y-4">
                            <div className="flex items-center justify-between">
                                <h3 className="font-headline text-base font-bold text-slate-900">Sincronização SIEPE</h3>
                                <RefreshCw className="h-4 w-4 text-brand" />
                            </div>
                            <div className="space-y-2 text-xs">
                                <InfoRow
                                    label="Última sincronização"
                                    value={
                                        operacao.siepe.ultimaSync
                                            ? new Date(operacao.siepe.ultimaSync).toLocaleString('pt-BR')
                                            : 'Nunca'
                                    }
                                />
                                <InfoRow label="Turmas vinculadas" value={`${operacao.siepe.turmasSincronizadas}/${stats.totalTurmas}`} />
                                <InfoRow label="Mapas de alunos em cache" value={String(operacao.siepe.alunosComMapa)} />
                            </div>
                            {operacao.siepe.logsRecentes.length > 0 && (
                                <div className="pt-2 border-t border-slate-100 space-y-1.5">
                                    <p className="text-[11px] font-bold uppercase text-slate-400">Últimos Logs</p>
                                    {operacao.siepe.logsRecentes.slice(0, 5).map((log) => (
                                        <div key={log.id} className="flex items-center justify-between text-xs py-1">
                                            <span className="capitalize font-medium text-slate-700">{log.tipo}</span>
                                            <span
                                                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                                    log.status === 'sucesso'
                                                        ? 'bg-emerald-50 text-emerald-700'
                                                        : 'bg-red-50 text-red-700'
                                                }`}
                                            >
                                                {log.status}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Equipe por Perfil */}
                        <div className="cr-card p-6 space-y-4">
                            <div className="flex items-center justify-between">
                                <h3 className="font-headline text-base font-bold text-slate-900">Equipe da Escola</h3>
                                <Users className="h-4 w-4 text-brand" />
                            </div>
                            <div className="space-y-2 text-xs">
                                {operacao.equipePorPerfil.map((eq) => (
                                    <InfoRow key={eq.role} label={eq.role.toUpperCase()} value={`${eq.total} usuário(s)`} />
                                ))}
                                {operacao.equipePorPerfil.length === 0 && (
                                    <p className="text-slate-400">Nenhum usuário vinculado.</p>
                                )}
                            </div>
                            <div className="pt-3 border-t border-slate-100 text-xs text-slate-500 flex items-center gap-2">
                                <Building2 className="h-4 w-4 text-slate-400" />
                                <span>{escola.endereco || 'Endereço não informado'}</span>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </CentralLayout>
    );
}

function MiniKpi({
    label,
    value,
    sub,
    tone,
}: {
    label: string;
    value: string;
    sub: string;
    tone: 'brand' | 'emerald' | 'amber' | 'red';
}) {
    const colorMap = {
        brand: 'text-brand',
        emerald: 'text-emerald-700',
        amber: 'text-amber-700',
        red: 'text-red-700',
    };
    return (
        <div className="cr-card p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{label}</p>
            <p className={`mt-1 font-headline text-2xl font-extrabold tabular-nums ${colorMap[tone]}`}>
                {value}
            </p>
            <p className="mt-1 text-[11px] text-slate-500 truncate" title={sub}>
                {sub}
            </p>
        </div>
    );
}

function InfoRow({ label, value }: { label: string; value: string }) {
    return (
        <div className="flex items-center justify-between py-1.5 border-b border-slate-100 last:border-0">
            <span className="text-slate-500">{label}</span>
            <span className="font-mono font-semibold text-slate-800">{value}</span>
        </div>
    );
}

function InfoBox({
    label,
    value,
    tone = 'default',
}: {
    label: string;
    value: string;
    tone?: 'default' | 'brand' | 'emerald' | 'amber' | 'red';
}) {
    const toneClass = {
        default: 'text-slate-900',
        brand: 'text-brand',
        emerald: 'text-emerald-700',
        amber: 'text-amber-700',
        red: 'text-red-700',
    }[tone];

    return (
        <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3.5">
            <p className="text-[11px] font-semibold text-slate-500">{label}</p>
            <p className={`mt-1 font-headline text-2xl font-extrabold tabular-nums ${toneClass}`}>
                {value}
            </p>
        </div>
    );
}
