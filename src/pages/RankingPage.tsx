/**
 * Ranking Multidimensional — Central Regional - Chamada Diária
 *
 * Classifica escolas por Frequência, SIEPE Oficial, Risco LDB, Média de Notas e Busca Ativa,
 * com exportação Excel/CSV e gráfico de evolução histórica de 6 meses.
 */

import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
    CartesianGrid,
    Line,
    LineChart,
    ReferenceLine,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import {
    ChevronRight,
    FileSpreadsheet,
    Loader2,
    Medal,
    TrendingUp,
    Trophy,
} from 'lucide-react';
import {
    superAdminApi,
    type EscolaRanking,
    type FrequenciaMensal,
} from '@/lib/api';
import { CentralLayout } from '@/components/CentralLayout';
import { exportRankingExcel } from '@/lib/exportReports';

type SortKey = 'frequencia' | 'siepe' | 'notas' | 'busca_ativa' | 'risco';

function getMedalColor(pos: number): string {
    if (pos === 1) return 'text-amber-500';
    if (pos === 2) return 'text-slate-400';
    if (pos === 3) return 'text-amber-700';
    return 'text-slate-300';
}

function getFreqBadge(pct: number | null) {
    if (pct === null) return 'bg-slate-100 text-slate-500';
    if (pct >= 85) return 'bg-emerald-50 text-emerald-700';
    if (pct >= 75) return 'bg-sky-50 text-sky-700';
    return 'bg-red-50 text-red-700';
}

export function RankingPage() {
    const navigate = useNavigate();
    const [ranking, setRanking] = useState<EscolaRanking[]>([]);
    const [historico, setHistorico] = useState<FrequenciaMensal[]>([]);
    const [loading, setLoading] = useState(true);
    const [periodo, setPeriodo] = useState<'dia' | 'semana' | 'mes' | 'ano'>('mes');
    const [sortBy, setSortBy] = useState<SortKey>('frequencia');

    useEffect(() => {
        async function load() {
            setLoading(true);
            try {
                const [rankData, freqData] = await Promise.all([
                    superAdminApi.getRanking({ periodo }),
                    superAdminApi.getFrequenciaHistorica({ meses: 6 }),
                ]);
                setRanking(rankData);
                setHistorico(freqData);
            } catch {
                navigate('/login');
            } finally {
                setLoading(false);
            }
        }
        load();
    }, [periodo, navigate]);

    const sortedRanking = useMemo(() => {
        const list = [...ranking];
        list.sort((a, b) => {
            if (sortBy === 'siepe') return (b.percentual_siepe ?? -1) - (a.percentual_siepe ?? -1);
            if (sortBy === 'notas') return (b.media_notas ?? -1) - (a.media_notas ?? -1);
            if (sortBy === 'busca_ativa')
                return (b.taxa_recuperacao_busca_ativa ?? -1) - (a.taxa_recuperacao_busca_ativa ?? -1);
            if (sortBy === 'risco') return a.alunos_risco_ldb - b.alunos_risco_ldb;
            return b.percentual_frequencia - a.percentual_frequencia;
        });
        return list.map((item, idx) => ({ ...item, posicao: idx + 1 }));
    }, [ranking, sortBy]);

    const avgFreq =
        ranking.length > 0
            ? Math.round(
                  (ranking.reduce((s, r) => s + r.percentual_frequencia, 0) / ranking.length) * 10
              ) / 10
            : 0;

    return (
        <CentralLayout
            title="Ranking Multidimensional"
            subtitle="Comparativo regional de frequência, SIEPE, notas e efetividade da Busca Ativa"
            actions={
                <>
                    <div className="flex gap-1 bg-white rounded-xl p-1 border border-slate-200/80">
                        {(['dia', 'semana', 'mes', 'ano'] as const).map((p) => (
                            <button
                                key={p}
                                type="button"
                                onClick={() => setPeriodo(p)}
                                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                                    periodo === p
                                        ? 'bg-brand text-white'
                                        : 'text-slate-600 hover:bg-slate-100'
                                }`}
                            >
                                {p === 'dia' ? 'Hoje' : p === 'semana' ? 'Semana' : p === 'mes' ? 'Mês' : 'Ano'}
                            </button>
                        ))}
                    </div>
                    <button
                        type="button"
                        onClick={() => exportRankingExcel(sortedRanking, periodo)}
                        disabled={sortedRanking.length === 0}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                    >
                        <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
                        Exportar CSV
                    </button>
                </>
            }
        >
            {loading ? (
                <div className="flex justify-center py-24">
                    <Loader2 className="h-8 w-8 animate-spin text-brand" />
                </div>
            ) : (
                <div className="space-y-6">
                    {/* Resumo + Gráfico 6 meses */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                        <div className="space-y-3.5">
                            <div className="cr-card p-5">
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                                    Média Regional ({periodo})
                                </p>
                                <p className={`mt-1 font-headline text-4xl font-extrabold tabular-nums ${avgFreq >= 75 ? 'text-emerald-700' : 'text-red-700'}`}>
                                    {avgFreq}%
                                </p>
                                <p className="text-xs text-slate-500 mt-1">
                                    {ranking.length} escola(s) avaliada(s)
                                </p>
                            </div>
                            <div className="cr-card p-5">
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                                    Escolas ≥ 85%
                                </p>
                                <p className="mt-1 font-headline text-3xl font-extrabold text-brand tabular-nums">
                                    {ranking.filter((r) => r.percentual_frequencia >= 85).length}
                                </p>
                                <p className="text-xs text-slate-500 mt-1">faixa de excelência</p>
                            </div>
                            <div className="cr-card p-5">
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                                    Escolas Abaixo de 75% (LDB)
                                </p>
                                <p className="mt-1 font-headline text-3xl font-extrabold text-red-600 tabular-nums">
                                    {ranking.filter((r) => r.percentual_frequencia < 75 && r.total_registros > 0).length}
                                </p>
                                <p className="text-xs text-red-500 mt-1">requerem plano de ação</p>
                            </div>
                        </div>

                        <div className="lg:col-span-2 cr-card p-6">
                            <div className="flex items-center gap-2 mb-5">
                                <TrendingUp className="h-5 w-5 text-brand" />
                                <h2 className="font-headline text-base font-bold text-slate-900">
                                    Evolução Mensal Consolidada da Rede (6 meses)
                                </h2>
                            </div>
                            <ResponsiveContainer width="100%" height={250}>
                                <LineChart data={historico} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                    <XAxis dataKey="label" tick={{ fill: '#64748b', fontSize: 11 }} tickLine={false} axisLine={false} />
                                    <YAxis domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 11 }} tickLine={false} axisLine={false} tickFormatter={(v) => `${v}%`} />
                                    <ReferenceLine y={75} stroke="#dc2626" strokeDasharray="4 4" />
                                    <Tooltip formatter={(v: any) => [`${v}%`, 'Frequência']} />
                                    <Line type="monotone" dataKey="percentual" stroke="#004687" strokeWidth={2.5} dot={{ fill: '#004687', r: 4 }} activeDot={{ r: 6 }} />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    {/* Tabela Classificatória */}
                    <div className="cr-card overflow-hidden">
                        <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div>
                                <h2 className="font-headline text-base font-bold text-slate-900">
                                    Classificação Geral
                                </h2>
                                <p className="text-xs text-slate-500">
                                    Ordene por qualquer dimensão para analisar pontos fortes e gargalos da rede
                                </p>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                                {[
                                    { key: 'frequencia', label: 'Freq. Local' },
                                    { key: 'siepe', label: 'SIEPE' },
                                    { key: 'notas', label: 'Notas' },
                                    { key: 'busca_ativa', label: 'Busca Ativa' },
                                    { key: 'risco', label: 'Menor Risco' },
                                ].map((s) => (
                                    <button
                                        key={s.key}
                                        type="button"
                                        onClick={() => setSortBy(s.key as SortKey)}
                                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                                            sortBy === s.key
                                                ? 'bg-brand text-white'
                                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                        }`}
                                    >
                                        {s.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead className="bg-slate-50/80 border-b border-slate-100">
                                    <tr>
                                        <th className="px-5 py-3 text-left text-[11px] font-bold uppercase text-slate-500 w-14">#</th>
                                        <th className="px-4 py-3 text-left text-[11px] font-bold uppercase text-slate-500">Escola</th>
                                        <th className="px-4 py-3 text-center text-[11px] font-bold uppercase text-slate-500">Alunos</th>
                                        <th className="px-4 py-3 text-center text-[11px] font-bold uppercase text-slate-500">Freq. Local</th>
                                        <th className="px-4 py-3 text-center text-[11px] font-bold uppercase text-slate-500">SIEPE Oficial</th>
                                        <th className="px-4 py-3 text-center text-[11px] font-bold uppercase text-slate-500">Risco LDB</th>
                                        <th className="px-4 py-3 text-center text-[11px] font-bold uppercase text-slate-500">Média Notas</th>
                                        <th className="px-4 py-3 text-center text-[11px] font-bold uppercase text-slate-500">Recup. Busca Ativa</th>
                                        <th className="px-4 py-3 w-10"></th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {sortedRanking.map((escola) => (
                                        <tr key={escola.escola_id} className="hover:bg-slate-50/70 transition-colors">
                                            <td className="px-5 py-3.5">
                                                {escola.posicao <= 3 ? (
                                                    <Medal className={`h-5 w-5 ${getMedalColor(escola.posicao)}`} />
                                                ) : (
                                                    <span className="font-mono text-xs font-bold text-slate-400">
                                                        {escola.posicao}º
                                                    </span>
                                                )}
                                            </td>
                                            <td className="px-4 py-3.5 font-semibold text-slate-900">
                                                {escola.escola_nome}
                                            </td>
                                            <td className="px-4 py-3.5 text-center font-mono text-xs text-slate-600">
                                                {escola.total_alunos}
                                            </td>
                                            <td className="px-4 py-3.5 text-center">
                                                <span className={`inline-flex rounded-full px-2.5 py-0.5 font-mono text-xs font-bold ${getFreqBadge(escola.percentual_frequencia)}`}>
                                                    {escola.percentual_frequencia}%
                                                </span>
                                            </td>
                                            <td className="px-4 py-3.5 text-center">
                                                <span className={`inline-flex rounded-full px-2.5 py-0.5 font-mono text-xs font-bold ${getFreqBadge(escola.percentual_siepe)}`}>
                                                    {escola.percentual_siepe !== null ? `${escola.percentual_siepe}%` : '—'}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3.5 text-center font-mono text-xs font-bold text-red-600">
                                                {escola.alunos_risco_ldb}
                                            </td>
                                            <td className="px-4 py-3.5 text-center font-mono text-xs font-semibold text-slate-800">
                                                {escola.media_notas !== null && escola.media_notas !== undefined && Number.isFinite(Number(escola.media_notas))
                                                    ? Number(escola.media_notas).toFixed(1).replace('.', ',')
                                                    : '—'}
                                            </td>
                                            <td className="px-4 py-3.5 text-center font-mono text-xs font-semibold text-emerald-700">
                                                {escola.taxa_recuperacao_busca_ativa !== null
                                                    ? `${escola.taxa_recuperacao_busca_ativa}%`
                                                    : '—'}
                                            </td>
                                            <td className="px-4 py-3.5 text-right">
                                                <Link
                                                    to={`/escolas/${escola.escola_id}`}
                                                    className="inline-flex p-1.5 rounded-lg text-slate-400 hover:bg-brand-soft hover:text-brand"
                                                >
                                                    <ChevronRight className="h-4 w-4" />
                                                </Link>
                                            </td>
                                        </tr>
                                    ))}
                                    {sortedRanking.length === 0 && (
                                        <tr>
                                            <td colSpan={9} className="px-6 py-14 text-center text-slate-400">
                                                <Trophy className="h-10 w-10 mx-auto mb-2 opacity-25" />
                                                <p className="text-xs">Nenhum dado encontrado para o período.</p>
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}
        </CentralLayout>
    );
}
