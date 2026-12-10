/**
 * Exportação Executiva — Central Regional - Chamada Diária
 *
 * Gera relatórios formais em PDF (jsPDF + autoTable) e Excel/CSV (UTF-8 BOM)
 * tanto para a visão consolidada da Rede quanto para o Dossiê 360° de uma Escola.
 */

import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { DashboardStats, EscolaDashboard, EscolaRanking } from '@/lib/api';

function downloadBlob(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function escapeCsvCell(val: unknown): string {
    const str = val === null || val === undefined ? '' : String(val);
    if (str.includes(';') || str.includes('"') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
}

function downloadCsv(headers: string[], rows: unknown[][], filename: string) {
    const lines = [
        headers.map(escapeCsvCell).join(';'),
        ...rows.map((r) => r.map(escapeCsvCell).join(';')),
    ];
    const bom = '\uFEFF';
    const blob = new Blob([bom + lines.join('\r\n')], {
        type: 'text/csv;charset=utf-8;',
    });
    downloadBlob(blob, filename);
}

async function loadLogoBase64(): Promise<string | null> {
    try {
        const res = await fetch('/pwa-192x192.png');
        if (!res.ok) return null;
        const blob = await res.blob();
        return await new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(String(reader.result || ''));
            reader.readAsDataURL(blob);
        });
    } catch {
        return null;
    }
}

function addPdfHeader(doc: jsPDF, logo: string | null, title: string, subtitle: string) {
    const pageW = doc.internal.pageSize.getWidth();
    doc.setFillColor(0, 70, 135);
    doc.rect(0, 0, pageW, 28, 'F');

    if (logo) {
        try {
            doc.setFillColor(255, 255, 255);
            doc.roundedRect(12, 5, 18, 18, 3, 3, 'F');
            doc.addImage(logo, 'PNG', 14, 7, 14, 14);
        } catch {
            // ignore image issue
        }
    }

    const xText = logo ? 35 : 14;
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text(title, xText, 13);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(subtitle, xText, 20);

    doc.setFontSize(8);
    doc.text(
        `Emitido em ${new Date().toLocaleDateString('pt-BR')} às ${new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`,
        pageW - 14,
        20,
        { align: 'right' }
    );
    doc.setTextColor(15, 23, 42);
}

function addPdfFooter(doc: jsPDF) {
    const totalPages = Math.max(1, doc.internal.pages.length - 1);
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();
    for (let i = 1; i <= totalPages; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text('Central Regional — Chamada Diária · Documento Executivo', 14, pageH - 8);
        doc.text(`Página ${i} de ${totalPages}`, pageW - 14, pageH - 8, { align: 'right' });
    }
}

export async function exportRegionalPdf(stats: DashboardStats, scopeLabel: string) {
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const logo = await loadLogoBase64();

    addPdfHeader(
        doc,
        logo,
        'Relatório Executivo da Rede Escolar',
        `Central Regional — Chamada Diária · Escopo: ${scopeLabel}`
    );

    // Bloco KPIs
    let y = 35;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('1. Indicadores Consolidados da Rede', 14, y);
    y += 4;

    autoTable(doc, {
        startY: y,
        head: [['Indicador', 'Valor', 'Detalhamento']],
        body: [
            [
                'Escolas Ativas / Total',
                `${stats.escolasAtivas} / ${stats.totalEscolas}`,
                `${stats.escolasPendentes} pendente(s) · ${stats.totalTurmas} turmas · ${stats.totalAlunos.toLocaleString('pt-BR')} alunos`,
            ],
            [
                'Frequência Hoje',
                `${stats.percentualFrequenciaHoje}%`,
                `${stats.presencasHoje} presentes · ${stats.justificadasHoje} justificadas · ${stats.faltasHoje} faltas NJ`,
            ],
            [
                'Frequência no Mês',
                `${stats.percentualFrequenciaMes}%`,
                `${stats.presencasMes.toLocaleString('pt-BR')} presentes · ${stats.faltasMes.toLocaleString('pt-BR')} faltas NJ`,
            ],
            [
                'Risco de Evasão (LDB < 75%)',
                `${stats.alunosEmRisco} aluno(s)`,
                `${stats.alunosRiscoPeDeMeia} beneficiário(s) Pé-de-Meia abaixo de 80%`,
            ],
            [
                'Busca Ativa Escolar',
                `${stats.buscaAtiva.abertos} abertos · ${stats.buscaAtiva.taxaRecuperacao}% recup.`,
                `${stats.buscaAtiva.recuperados} recuperados · ${stats.buscaAtiva.criticosSemContato} críticos sem 1º contato`,
            ],
            [
                'Desempenho Acadêmico (Rede)',
                stats.desempenho.mediaRede !== null
                    ? stats.desempenho.mediaRede.toFixed(1).replace('.', ',')
                    : '—',
                `${stats.desempenho.percentualNotasAbaixo6}% das notas abaixo de 6,0`,
            ],
        ],
        headStyles: { fillColor: [0, 70, 135], fontSize: 9 },
        styles: { fontSize: 8.5, cellPadding: 2.5 },
        theme: 'grid',
    });

    y = ((doc as any).lastAutoTable?.finalY || y + 40) + 8;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('2. Quadro Comparativo por Escola', 14, y);
    y += 4;

    autoTable(doc, {
        startY: y,
        head: [['Escola', 'Alunos', 'Freq. Mês', 'Freq. SIEPE', 'Risco LDB', 'Busca Ativa', 'Média']],
        body: stats.comparativoEscolas.map((e) => [
            e.nome,
            e.totalAlunos,
            `${e.percentualMes}%`,
            e.percentualSiepe !== null ? `${e.percentualSiepe}%` : '—',
            e.alunosRiscoLdb,
            e.casosBuscaAtivaAbertos,
            e.mediaNotas !== null ? e.mediaNotas.toFixed(1).replace('.', ',') : '—',
        ]),
        headStyles: { fillColor: [11, 25, 44], fontSize: 8.5 },
        styles: { fontSize: 8, cellPadding: 2.2 },
        columnStyles: {
            1: { halign: 'center' },
            2: { halign: 'center' },
            3: { halign: 'center' },
            4: { halign: 'center' },
            5: { halign: 'center' },
            6: { halign: 'center' },
        },
        theme: 'striped',
    });

    addPdfFooter(doc);
    doc.save(`Relatorio_Central_Regional_${new Date().toISOString().slice(0, 10)}.pdf`);
}

export function exportRegionalExcel(stats: DashboardStats) {
    downloadCsv(
        [
            'Escola',
            'Alunos Ativos',
            'Frequência Mês (%)',
            'Frequência SIEPE (%)',
            'Alunos Risco LDB (<75%)',
            'Busca Ativa (Abertos)',
            'Média de Notas',
            'Última Sync SIEPE',
        ],
        stats.comparativoEscolas.map((e) => [
            e.nome,
            e.totalAlunos,
            e.percentualMes,
            e.percentualSiepe ?? '',
            e.alunosRiscoLdb,
            e.casosBuscaAtivaAbertos,
            e.mediaNotas ?? '',
            e.ultimaSyncSiepe ? new Date(e.ultimaSyncSiepe).toLocaleDateString('pt-BR') : '',
        ]),
        `Relatorio_Central_Regional_${new Date().toISOString().slice(0, 10)}.csv`
    );
}

export function exportRankingExcel(ranking: EscolaRanking[], periodo: string) {
    downloadCsv(
        [
            'Posição',
            'Escola',
            'Alunos',
            'Turmas',
            'Frequência Local (%)',
            'Frequência SIEPE (%)',
            'Risco LDB',
            'Média Notas',
            'Taxa Recup. Busca Ativa (%)',
            'Presenças',
            'Faltas NJ',
        ],
        ranking.map((r) => [
            r.posicao,
            r.escola_nome,
            r.total_alunos,
            r.total_turmas,
            r.percentual_frequencia,
            r.percentual_siepe ?? '',
            r.alunos_risco_ldb,
            r.media_notas ?? '',
            r.taxa_recuperacao_busca_ativa ?? '',
            r.total_presencas,
            r.total_faltas,
        ]),
        `Ranking_Regional_${periodo}_${new Date().toISOString().slice(0, 10)}.csv`
    );
}

export async function exportEscola360Pdf(dashboard: EscolaDashboard) {
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const logo = await loadLogoBase64();
    const { escola, stats, frequencia, turmasFrequencia, buscaAtiva, alunosRisco, desempenho, programasSociais } =
        dashboard;

    addPdfHeader(
        doc,
        logo,
        `Dossiê 360° — ${escola.nome}`,
        `Central Regional — Chamada Diária · Ano Letivo: ${stats.anoLetivoAtivo || 'Ativo'}`
    );

    let y = 35;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('1. Síntese Executiva da Unidade Escolar', 14, y);
    y += 4;

    autoTable(doc, {
        startY: y,
        head: [['Dimensão', 'Indicador Principal', 'Contexto']],
        body: [
            [
                'Estrutura',
                `${stats.totalAlunos} alunos · ${stats.totalTurmas} turmas`,
                `${stats.totalDisciplinas} disciplinas · ${stats.totalUsuarios} usuários · Adesão hoje: ${stats.taxaAdesaoHoje}%`,
            ],
            [
                'Frequência Local',
                `Hoje: ${frequencia.percentualHoje}% · Mês: ${frequencia.percentualMes}%`,
                `Mês: ${frequencia.presencasMes}P · ${frequencia.justificadasMes} FJ · ${frequencia.faltasMes} FNJ`,
            ],
            [
                'Frequência SIEPE & Risco',
                stats.mediaSiepe !== null ? `SIEPE: ${stats.mediaSiepe}%` : 'SIEPE não sincronizado',
                `${stats.alunosRiscoLdb} aluno(s) em risco LDB (< 75%)`,
            ],
            [
                'Busca Ativa Escolar',
                `${buscaAtiva.abertos + buscaAtiva.emAcompanhamento} ativos · ${buscaAtiva.taxaRecuperacao}% recup.`,
                `${buscaAtiva.recuperados} recuperados de ${buscaAtiva.total} casos · ${buscaAtiva.criticosSemContato} críticos sem contato`,
            ],
            [
                'Desempenho Acadêmico',
                desempenho.mediaGeral !== null
                    ? `Média ${desempenho.mediaGeral.toFixed(1).replace('.', ',')}`
                    : 'Sem notas lançadas',
                desempenho.taxaAprovacao !== null
                    ? `${desempenho.taxaAprovacao}% de médias ≥ 6,0 (${desempenho.totalNotas} notas)`
                    : '—',
            ],
            [
                'Programas Sociais',
                `Pé-de-Meia: ${programasSociais.peDeMeia} (${programasSociais.peDeMeiaEmRisco} em risco <80%)`,
                `Bolsa Família: ${programasSociais.bolsaFamilia} · Transporte: ${programasSociais.transporteEscolar}`,
            ],
        ],
        headStyles: { fillColor: [0, 70, 135], fontSize: 9 },
        styles: { fontSize: 8.5, cellPadding: 2.4 },
        theme: 'grid',
    });

    y = ((doc as any).lastAutoTable?.finalY || y + 40) + 8;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('2. Desempenho por Turma (Frequência Local × SIEPE)', 14, y);
    y += 4;

    autoTable(doc, {
        startY: y,
        head: [['Turma', 'Turno', 'Alunos', 'Freq. Mês', 'Freq. SIEPE', 'Risco LDB', 'Chamada Hoje']],
        body: turmasFrequencia.map((t) => [
            t.turma_nome,
            t.turno || '—',
            t.total_alunos,
            `${t.percentual_frequencia}%`,
            t.percentual_siepe !== null ? `${t.percentual_siepe}%` : '—',
            t.alunos_risco_ldb,
            t.chamada_hoje ? 'Sim' : 'Não',
        ]),
        headStyles: { fillColor: [11, 25, 44], fontSize: 8.5 },
        styles: { fontSize: 8, cellPadding: 2 },
        theme: 'striped',
    });

    if (alunosRisco.length > 0) {
        doc.addPage();
        addPdfHeader(doc, logo, `Dossiê 360° — ${escola.nome}`, 'Estudantes em Alerta Prioritário (LDB / Pé-de-Meia)');
        autoTable(doc, {
            startY: 36,
            head: [['Estudante', 'Turma', 'Freq. Mês', 'SIEPE', 'Faltas Mês', 'Alertas', 'Busca Ativa']],
            body: alunosRisco.slice(0, 35).map((a) => [
                a.aluno_nome,
                a.turma_nome,
                a.percentual_local_mes !== null ? `${a.percentual_local_mes}%` : '—',
                a.percentual_siepe !== null ? `${a.percentual_siepe}%` : '—',
                a.faltas_nj_mes,
                [a.risco_ldb ? 'LDB <75%' : null, a.risco_pe_de_meia ? 'Pé-de-Meia <80%' : null]
                    .filter(Boolean)
                    .join(' · ') || 'Faltas',
                a.busca_ativa_status || 'Sem caso',
            ]),
            headStyles: { fillColor: [185, 28, 28], fontSize: 8.5 },
            styles: { fontSize: 7.8, cellPadding: 2 },
            theme: 'striped',
        });
    }

    addPdfFooter(doc);
    const slug = escola.nome.replace(/[^a-zA-Z0-9]+/g, '_').slice(0, 30);
    doc.save(`Dossie_360_${slug}_${new Date().toISOString().slice(0, 10)}.pdf`);
}

export function exportEscola360Excel(dashboard: EscolaDashboard) {
    const slug = dashboard.escola.nome.replace(/[^a-zA-Z0-9]+/g, '_').slice(0, 30);
    downloadCsv(
        [
            'Estudante',
            'Matrícula',
            'Turma',
            'Freq. Mês (%)',
            'Freq. SIEPE (%)',
            'Faltas NJ Mês',
            'Aulas FNJ SIEPE',
            'Risco LDB (<75%)',
            'Pé-de-Meia',
            'Risco Pé-de-Meia (<80%)',
            'Status Busca Ativa',
        ],
        dashboard.alunosRisco.map((a) => [
            a.aluno_nome,
            a.matricula || '',
            a.turma_nome,
            a.percentual_local_mes ?? '',
            a.percentual_siepe ?? '',
            a.faltas_nj_mes,
            a.aulas_fnj_siepe ?? '',
            a.risco_ldb ? 'Sim' : 'Não',
            a.recebe_pe_de_meia ? 'Sim' : 'Não',
            a.risco_pe_de_meia ? 'Sim' : 'Não',
            a.busca_ativa_status || 'Sem caso',
        ]),
        `Alunos_Risco_${slug}_${new Date().toISOString().slice(0, 10)}.csv`
    );
}
