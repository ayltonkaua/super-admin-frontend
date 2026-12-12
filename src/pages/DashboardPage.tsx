/**
 * Dashboard Executivo da Rede — Central Regional - Chamada Diária
 *
 * Exibe indicadores consolidados sem limite de 1000 linhas (via RPC SQL):
 * Frequência Hoje/Mês, Alunos em Risco LDB/Pé-de-Meia, Busca Ativa, Desempenho SIEPE,
 * Central de Alertas Prioritários, Tendência 14 dias, Comparativo de Escolas e Exportação PDF/Excel.
 */

import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
    Area,
    AreaChart,
    Bar,
    BarChart,
    CartesianGrid,
    ReferenceLine,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import {
    Activity,
    AlertTriangle,
    ArrowUpRight,
    BarChart3,
    Building2,
    FileDown,
    FileSpreadsheet,
    GraduationCap,
    HeartHandshake,
    Loader2,
    ShieldAlert,
    TrendingUp,
} from 'lucide-react';
import {
    getStoredUser,
    superAdminApi,
    type DashboardStats,
} from '@/lib/api';
import { CentralLayout } from '@/components/CentralLayout';
import { exportRegionalExcel, exportRegionalPdf } from '@/lib/exportReports';

export function DashboardPage() {
    const navigate = useNavigate();
    const [stats, setStats] = useState<DashboardStats | null>(null);
    const [loading, setLoading] = useState(true);
    const [exportingPdf, setExportingPdf] = useState(false);

    const user = getStoredUser();
    const scopeLabel =
        user?.role === 'gerencia' && user.gerencias?.[0]
            ? user.gerencias[0].nome
            : 'Todas as Escolas da Rede';

    useEffect(() => {
        async function load() {
            setLoading(true);
            try {
                const data = await superAdminApi.getStats();
                setStats(data);
            } catch {
                navigate('/login');
            } finally {
                setLoading(false);
            }
        }
        load();
    }, [navigate]);

    const handleExportPdf = async () => {
        if (!stats || exportingPdf) return;
        setExportingPdf(true);
        try {
            await exportRegionalPdf(stats, scopeLabel);
        } finally {
            setExportingPdf(false);
        }
    };

    if (loading || !stats) {
        return (
            <CentralLayout title="Visão Geral da Rede" subtitle={scopeLabel}>
                <div className="flex flex-col items-center justify-center py-24 gap-3 text-slate-500">
                    <Loader2 className="h-8 w-8 animate-spin text-brand" />
                    <p className="text-sm font-medium">Consolidando indicadores da rede...</p>
                </div>
            </CentralLayout>
        );
    }

    const buscaAtiva = stats.buscaAtiva || {
        total: 0,
        abertos: 0,
        recuperados: 0,
        criticosSemContato: 0,
        taxaRecuperacao: 0,
        barreiras: [],
    };
    const desempenho = stats.desempenho || {
        mediaRede: null,
        alunosComNotas: 0,
        percentualNotasAbaixo6: 0,
    };
    const comparativoEscolas = Array.isArray(stats.comparativoEscolas)
        ? stats.comparativoEscolas
        : [];
    const escolasSemChamadaHoje = Array.isArray(stats.escolasSemChamadaHoje)
        ? stats.escolasSemChamadaHoje
        : [];
    const mediaRedeNum =
        desempenho.mediaRede !== null && desempenho.mediaRede !== undefined && Number.isFinite(Number(desempenho.mediaRede))
            ? Number(desempenho.mediaRede)
            : null;

    const trendData = (stats.tendencia7dias || []).map((d) => ({
        name: d.label,
        frequencia: Number(d.percentual) || 0,
        presencas: Number(d.presencas) || 0,
        faltas: Number(d.faltas) || 0,
    }));

    const compChartData = comparativoEscolas.slice(0, 10).map((e) => ({
        nome: e.nome.length > 18 ? `${e.nome.slice(0, 18)}…` : e.nome,
        fullNome: e.nome,
        mes: Number(e.percentualMes) || 0,
        siepe: Number(e.percentualSiepe ?? 0) || 0,
    }));

    const escolasAbaixo75 = comparativoEscolas.filter(
        (e) => Number(e.percentualMes) > 0 && Number(e.percentualMes) < 75
    );

    return (
        <CentralLayout
            title="Visão Geral da Rede"
            subtitle={`Central Regional — Chamada Diária · ${scopeLabel}`}
            actions={
                <>
                    <button
                        type="button"
                        onClick={() => exportRegionalExcel(stats)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                    >
                        <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
                        Excel / CSV
                    </button>
                    <button
                        type="button"
                        onClick={handleExportPdf}
                        disabled={exportingPdf}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-container transition-colors disabled:opacity-60"
                    >
                        {exportingPdf ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                            <FileDown className="h-4 w-4" />
                        )}
                        Relatório PDF
                    </button>
                </>
            }
        >
            <div className="space-y-6">
                {/* Faixa de 6 KPIs Executivos */}
                <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                    <KpiCard
                        title="Frequência Hoje"
                        value={`${stats.percentualFrequenciaHoje ?? 0}%`}
                        subtitle={`${stats.turmasComChamadaHoje ?? 0}/${stats.totalTurmas ?? 0} turmas com chamada · ${stats.presencasHoje ?? 0}P / ${stats.faltasHoje ?? 0}F`}
                        icon={Activity}
                        accent={(stats.percentualFrequenciaHoje ?? 0) >= 75 ? 'emerald' : 'amber'}
                    />
                    <KpiCard
                        title="Frequência no Mês"
                        value={`${stats.percentualFrequenciaMes ?? 0}%`}
                        subtitle={`${(stats.presencasMes ?? 0).toLocaleString('pt-BR')} presentes · ${(stats.justificadasMes ?? 0).toLocaleString('pt-BR')} justificadas`}
                        icon={BarChart3}
                        accent={(stats.percentualFrequenciaMes ?? 0) >= 75 ? 'brand' : 'red'}
                    />
                    <KpiCard
                        title="Alunos em Risco LDB (< 75%)"
                        value={(stats.alunosEmRisco ?? 0).toLocaleString('pt-BR')}
                        subtitle={`${stats.alunosRiscoPeDeMeia ?? 0} beneficiário(s) Pé-de-Meia abaixo de 80%`}
                        icon={ShieldAlert}
                        accent={(stats.alunosEmRisco ?? 0) > 0 ? 'red' : 'emerald'}
                    />
                    <KpiCard
                        title="Busca Ativa Escolar"
                        value={`${buscaAtiva.abertos} ativos`}
                        subtitle={`${buscaAtiva.recuperados} recuperados (${buscaAtiva.taxaRecuperacao}%) · ${buscaAtiva.criticosSemContato} sem 1º contato`}
                        icon={HeartHandshake}
                        accent={buscaAtiva.criticosSemContato > 0 ? 'amber' : 'emerald'}
                    />
                    <KpiCard
                        title="Média Acadêmica da Rede"
                        value={
                            mediaRedeNum !== null
                                ? mediaRedeNum.toFixed(1).replace('.', ',')
                                : '—'
                        }
                        subtitle={`${desempenho.percentualNotasAbaixo6}% das notas abaixo de 6,0 (${desempenho.alunosComNotas} alunos)`}
                        icon={GraduationCap}
                        accent={mediaRedeNum !== null && mediaRedeNum >= 6 ? 'brand' : 'amber'}
                    />
                    <KpiCard
                        title="Rede Monitorada"
                        value={`${stats.escolasAtivas} escola(s)`}
                        subtitle={`${stats.totalAlunos.toLocaleString('pt-BR')} alunos ativos · ${stats.totalTurmas} turmas · ${stats.escolasPendentes} pendente(s)`}
                        icon={Building2}
                        accent="slate"
                    />
                </section>

                {/* Central de Alertas Prioritários */}
                {(escolasSemChamadaHoje.length > 0 ||
                    escolasAbaixo75.length > 0 ||
                    buscaAtiva.criticosSemContato > 0) && (
                    <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        {escolasSemChamadaHoje.length > 0 && (
                            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5 space-y-3">
                                <div className="flex items-center gap-2.5">
                                    <div className="p-2 rounded-xl bg-amber-100 text-amber-700">
                                        <AlertTriangle className="h-4 w-4" />
                                    </div>
                                    <div>
                                        <h2 className="font-headline text-sm font-bold text-amber-950">
                                            Escolas sem chamada registrada hoje ({escolasSemChamadaHoje.length})
                                        </h2>
                                        <p className="text-xs text-amber-800/80">
                                            Clique em uma unidade para inspecionar a adesão por turma.
                                        </p>
                                    </div>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    {escolasSemChamadaHoje.slice(0, 8).map((e) => (
                                        <Link
                                            key={e.id}
                                            to={`/escolas/${e.id}`}
                                            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:border-brand hover:text-brand transition-colors"
                                        >
                                            {e.nome}
                                            <ArrowUpRight className="h-3.5 w-3.5" />
                                        </Link>
                                    ))}
                                </div>
                            </div>
                        )}

                        {(escolasAbaixo75.length > 0 || buscaAtiva.criticosSemContato > 0) && (
                            <div className="rounded-2xl border border-red-200 bg-red-50/70 p-5 space-y-3">
                                <div className="flex items-center gap-2.5">
                                    <div className="p-2 rounded-xl bg-red-100 text-red-700">
                                        <ShieldAlert className="h-4 w-4" />
                                    </div>
                                    <div>
                                        <h2 className="font-headline text-sm font-bold text-red-950">
                                            Alertas Críticos de Frequência & Busca Ativa
                                        </h2>
                                        <p className="text-xs text-red-800/80">
                                            {buscaAtiva.criticosSemContato} caso(s) de alto risco aguardando primeiro contato na rede.
                                        </p>
                                    </div>
                                </div>
                                {escolasAbaixo75.length > 0 && (
                                    <div className="flex flex-wrap gap-2">
                                        {escolasAbaixo75.map((e) => (
                                            <Link
                                                key={e.id}
                                                to={`/escolas/${e.id}`}
                                                className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100/50 transition-colors"
                                            >
                                                {e.nome} ({e.percentualMes}%)
                                                <ArrowUpRight className="h-3.5 w-3.5" />
                                            </Link>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}
                    </section>
                )}

                {/* Gráficos: Tendência 14 dias + Barreiras Busca Ativa */}
                <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                    <div className="lg:col-span-2 cr-card p-6">
                        <div className="flex items-center justify-between mb-5">
                            <div>
                                <h2 className="font-headline text-base font-bold text-slate-900">
                                    Evolução Diária de Frequência (14 dias)
                                </h2>
                                <p className="text-xs text-slate-500">
                                    Percentual consolidado com faltas justificadas contabilizadas · Linha tracejada = Meta LDB 75%
                                </p>
                            </div>
                            <div className="p-2 rounded-xl bg-brand-soft text-brand">
                                <TrendingUp className="h-5 w-5" />
                            </div>
                        </div>

                        <ResponsiveContainer width="100%" height={260}>
                            <AreaChart data={trendData} margin={{ top: 10, right: 12, left: -18, bottom: 0 }}>
                                <defs>
                                    <linearGradient id="crFreqGrad" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#004687" stopOpacity={0.28} />
                                        <stop offset="95%" stopColor="#004687" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 11 }} tickLine={false} axisLine={false} />
                                <YAxis domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 11 }} tickLine={false} axisLine={false} tickFormatter={(v) => `${v}%`} />
                                <ReferenceLine y={75} stroke="#dc2626" strokeDasharray="4 4" />
                                <Tooltip
                                    contentStyle={{
                                        borderRadius: '12px',
                                        border: '1px solid #e2e8f0',
                                        boxShadow: '0 6px 20px rgba(15,23,42,0.08)',
                                    }}
                                    formatter={(value: any) => [`${value}%`, 'Frequência']}
                                />
                                <Area
                                    type="monotone"
                                    dataKey="frequencia"
                                    stroke="#004687"
                                    strokeWidth={2.5}
                                    fill="url(#crFreqGrad)"
                                    dot={{ fill: '#004687', r: 3.5 }}
                                    activeDot={{ r: 5.5 }}
                                />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>

                    {/* Principais Barreiras da Busca Ativa */}
                    <div className="cr-card p-6 flex flex-col justify-between">
                        <div>
                            <h2 className="font-headline text-base font-bold text-slate-900">
                                Principais Barreiras de Evasão
                            </h2>
                            <p className="text-xs text-slate-500 mb-4">
                                Motivos registrados nos casos de Busca Ativa da rede
                            </p>

                            {(buscaAtiva.barreiras || []).length === 0 ? (
                                <p className="py-12 text-center text-xs text-slate-400">
                                    Nenhuma barreira registrada ainda.
                                </p>
                            ) : (
                                <div className="space-y-3">
                                    {(buscaAtiva.barreiras || []).map((b) => {
                                        const maxQtd = buscaAtiva.barreiras[0]?.quantidade || 1;
                                        const pct = Math.round((b.quantidade / maxQtd) * 100);
                                        return (
                                            <div key={b.barreira}>
                                                <div className="flex items-center justify-between text-xs mb-1">
                                                    <span className="font-medium text-slate-700 truncate pr-2">
                                                        {b.barreira}
                                                    </span>
                                                    <span className="font-mono font-bold text-slate-900 tabular-nums">
                                                        {b.quantidade}
                                                    </span>
                                                </div>
                                                <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                                                    <div
                                                        className="h-full rounded-full bg-brand"
                                                        style={{ width: `${pct}%` }}
                                                    />
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                            <span>Total de casos: <strong className="text-slate-800">{buscaAtiva.total}</strong></span>
                            <span className="font-semibold text-emerald-700">
                                {buscaAtiva.taxaRecuperacao}% recuperados
                            </span>
                        </div>
                    </div>
                </section>

                {/* Comparativo Direto das Escolas */}
                <section className="cr-card overflow-hidden">
                    <div className="p-5 sm:p-6 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h2 className="font-headline text-base font-bold text-slate-900">
                                Quadro Comparativo das Unidades Escolares
                            </h2>
                            <p className="text-xs text-slate-500">
                                Clique em qualquer escola para abrir o Raio-X 360° em 6 abas
                            </p>
                        </div>
                        <Link
                            to="/escolas"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
                        >
                            Gerenciar todas as escolas
                            <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                    </div>

                    {compChartData.length > 0 && (
                        <div className="px-6 pt-5 pb-2 border-b border-slate-100">
                            <ResponsiveContainer width="100%" height={200}>
                                <BarChart data={compChartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                                    <XAxis dataKey="nome" tick={{ fill: '#64748b', fontSize: 11 }} tickLine={false} axisLine={false} />
                                    <YAxis domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 11 }} tickLine={false} axisLine={false} tickFormatter={(v) => `${v}%`} />
                                    <ReferenceLine y={75} stroke="#dc2626" strokeDasharray="4 4" />
                                    <Tooltip formatter={(v: any, name: any) => [`${v}%`, name === 'mes' ? 'Freq. Mês' : 'Freq. SIEPE']} />
                                    <Bar dataKey="mes" name="mes" fill="#004687" radius={[6, 6, 0, 0]} maxBarSize={36} />
                                    <Bar dataKey="siepe" name="siepe" fill="#0EA5E9" radius={[6, 6, 0, 0]} maxBarSize={36} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    )}

                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-slate-50/80 border-b border-slate-100">
                                <tr>
                                    <th className="px-5 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                        Escola
                                    </th>
                                    <th className="px-4 py-3 text-center text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                        Alunos
                                    </th>
                                    <th className="px-4 py-3 text-center text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                        Freq. Mês
                                    </th>
                                    <th className="px-4 py-3 text-center text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                        SIEPE Oficial
                                    </th>
                                    <th className="px-4 py-3 text-center text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                        Risco LDB
                                    </th>
                                    <th className="px-4 py-3 text-center text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                        Busca Ativa
                                    </th>
                                    <th className="px-4 py-3 text-center text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                        Média Notas
                                    </th>
                                    <th className="px-5 py-3 text-right text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                        Ação
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {comparativoEscolas.map((escola) => (
                                    <tr key={escola.id} className="hover:bg-slate-50/70 transition-colors">
                                        <td className="px-5 py-3.5 font-semibold text-slate-900">
                                            {escola.nome}
                                        </td>
                                        <td className="px-4 py-3.5 text-center font-mono text-xs text-slate-600 tabular-nums">
                                            {escola.totalAlunos ?? 0}
                                        </td>
                                        <td className="px-4 py-3.5 text-center">
                                            <span
                                                className={`inline-flex rounded-full px-2.5 py-0.5 font-mono text-xs font-bold tabular-nums ${
                                                    Number(escola.percentualMes) >= 85
                                                        ? 'bg-emerald-50 text-emerald-700'
                                                        : Number(escola.percentualMes) >= 75
                                                          ? 'bg-sky-50 text-sky-700'
                                                          : 'bg-red-50 text-red-700'
                                                }`}
                                            >
                                                {escola.percentualMes ?? 0}%
                                            </span>
                                        </td>
                                        <td className="px-4 py-3.5 text-center font-mono text-xs font-semibold text-slate-700 tabular-nums">
                                            {escola.percentualSiepe !== null && escola.percentualSiepe !== undefined ? `${escola.percentualSiepe}%` : '—'}
                                        </td>
                                        <td className="px-4 py-3.5 text-center">
                                            <span
                                                className={`inline-flex rounded-full px-2.5 py-0.5 font-mono text-xs font-bold tabular-nums ${
                                                    (escola.alunosRiscoLdb ?? 0) > 0
                                                        ? 'bg-red-50 text-red-700'
                                                        : 'bg-emerald-50 text-emerald-700'
                                                }`}
                                            >
                                                {escola.alunosRiscoLdb ?? 0}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3.5 text-center font-mono text-xs text-slate-700 tabular-nums">
                                            {escola.casosBuscaAtivaAbertos ?? 0} abertos
                                        </td>
                                        <td className="px-4 py-3.5 text-center font-mono text-xs font-semibold text-slate-800 tabular-nums">
                                            {escola.mediaNotas !== null && escola.mediaNotas !== undefined && Number.isFinite(Number(escola.mediaNotas))
                                                ? Number(escola.mediaNotas).toFixed(1).replace('.', ',')
                                                : '—'}
                                        </td>
                                        <td className="px-5 py-3.5 text-right">
                                            <Link
                                                to={`/escolas/${escola.id}`}
                                                className="inline-flex items-center gap-1 rounded-lg bg-brand-soft px-3 py-1.5 text-xs font-semibold text-brand hover:bg-brand hover:text-white transition-colors"
                                            >
                                                Raio-X 360°
                                                <ArrowUpRight className="h-3.5 w-3.5" />
                                            </Link>
                                        </td>
                                    </tr>
                                ))}
                                {comparativoEscolas.length === 0 && (
                                    <tr>
                                        <td colSpan={8} className="px-6 py-12 text-center text-xs text-slate-400">
                                            Nenhuma escola ativa vinculada ao escopo atual.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>
            </div>
        </CentralLayout>
    );
}

function KpiCard({
    title,
    value,
    subtitle,
    icon: Icon,
    accent,
}: {
    title: string;
    value: string;
    subtitle: string;
    icon: React.ElementType;
    accent: 'brand' | 'emerald' | 'amber' | 'red' | 'slate';
}) {
    const styles = {
        brand: 'bg-brand-soft text-brand',
        emerald: 'bg-emerald-50 text-emerald-700',
        amber: 'bg-amber-50 text-amber-700',
        red: 'bg-red-50 text-red-700',
        slate: 'bg-slate-100 text-slate-700',
    };

    return (
        <div className="cr-kpi flex items-start justify-between gap-3">
            <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    {title}
                </p>
                <p className="mt-1.5 font-headline text-2xl sm:text-3xl font-extrabold text-slate-900 tabular-nums">
                    {value}
                </p>
                <p className="mt-1 text-xs text-slate-500 line-clamp-2">{subtitle}</p>
            </div>
            <div className={`p-2.5 rounded-xl shrink-0 ${styles[accent]}`}>
                <Icon className="h-5 w-5" />
            </div>
        </div>
    );
}
