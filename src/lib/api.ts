/**
 * Central Regional API Client
 * Suporta Super Admin (global) e Gerência Regional (escopo de escolas da rede).
 */

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api/v1';

let authToken: string | null = null;

export type CentralRole = 'super_admin' | 'gerencia';

export interface GerenciaSummary {
    id: string;
    nome: string;
    sigla?: string | null;
    uf?: string | null;
    municipio?: string | null;
}

export interface CentralUser {
    id: string;
    email?: string;
    role: CentralRole;
    gerencias: GerenciaSummary[];
    totalEscolasEscopo?: number | null;
}

export function setToken(token: string) {
    authToken = token;
    localStorage.setItem('superadmin_token', token);
}

export function getToken(): string | null {
    if (!authToken) {
        authToken = localStorage.getItem('superadmin_token');
    }
    return authToken;
}

export function setStoredUser(user: CentralUser) {
    localStorage.setItem('central_regional_user', JSON.stringify(user));
}

export function getStoredUser(): CentralUser | null {
    try {
        const raw = localStorage.getItem('central_regional_user');
        return raw ? (JSON.parse(raw) as CentralUser) : null;
    } catch {
        return null;
    }
}

export function clearToken() {
    authToken = null;
    localStorage.removeItem('superadmin_token');
    localStorage.removeItem('superadmin_refresh');
    localStorage.removeItem('central_regional_user');
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const token = getToken();

    const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers: {
            'Content-Type': 'application/json',
            ...(token && { Authorization: `Bearer ${token}` }),
            ...options.headers,
        },
    });

    const data = await response.json();

    if (!response.ok) {
        if (response.status === 401) {
            clearToken();
        }
        throw new Error(data.error || 'Erro na requisição');
    }

    return data;
}

// =============================
// Types — Dashboard & Ranking
// =============================

export interface TendenciaDia {
    data: string;
    label: string;
    percentual: number;
    presencas: number;
    justificadas?: number;
    faltas: number;
}

export interface ComparativoEscola {
    id: string;
    nome: string;
    totalAlunos: number;
    percentualMes: number;
    percentualSiepe: number | null;
    alunosRiscoLdb: number;
    mediaNotas: number | null;
    casosBuscaAtivaAbertos: number;
    ultimaSyncSiepe: string | null;
}

export interface DashboardStats {
    totalEscolas: number;
    escolasPendentes: number;
    escolasAtivas: number;
    escolasRejeitadas: number;
    totalAlunos: number;
    totalUsuarios: number;
    totalTurmas: number;
    chamadasHoje: number;
    presencasHoje: number;
    justificadasHoje: number;
    faltasHoje: number;
    turmasComChamadaHoje: number;
    percentualFrequenciaHoje: number;
    presencasMes: number;
    justificadasMes: number;
    faltasMes: number;
    percentualFrequenciaMes: number;
    alunosEmRisco: number;
    alunosRiscoPeDeMeia: number;
    alunosComSiepe: number;
    buscaAtiva: {
        total: number;
        abertos: number;
        recuperados: number;
        criticosSemContato: number;
        taxaRecuperacao: number;
        barreiras: { barreira: string; quantidade: number }[];
    };
    desempenho: {
        mediaRede: number | null;
        alunosComNotas: number;
        percentualNotasAbaixo6: number;
    };
    escolasSemChamadaHoje: { id: string; nome: string }[];
    tendencia7dias: TendenciaDia[];
    comparativoEscolas: ComparativoEscola[];
}

export interface Escola {
    id: string;
    nome: string;
    email: string;
    telefone?: string;
    endereco?: string;
    cor_primaria?: string;
    url_logo?: string;
    status: 'pendente' | 'aprovada' | 'rejeitada';
    retrospectiva_liberada?: boolean;
    criado_em: string;
    totalAlunos?: number;
    totalTurmas?: number;
    percentualMes?: number;
    percentualSiepe?: number | null;
    alunosRiscoLdb?: number;
    casosBuscaAtivaAbertos?: number;
    mediaNotas?: number | null;
}

export interface EscolaRanking {
    posicao: number;
    escola_id: string;
    escola_nome: string;
    total_alunos: number;
    total_turmas: number;
    total_presencas: number;
    total_justificadas: number;
    total_faltas: number;
    total_registros: number;
    percentual_frequencia: number;
    percentual_siepe: number | null;
    alunos_risco_ldb: number;
    media_notas: number | null;
    taxa_recuperacao_busca_ativa: number | null;
}

export interface FrequenciaMensal {
    mes: string;
    label: string;
    percentual: number;
    total_presencas: number;
    total_justificadas?: number;
    total_faltas: number;
    total_registros: number;
}

// =============================
// Types — Escola 360°
// =============================

export interface EscolaDashboard {
    escola: Escola;
    stats: {
        totalAlunos: number;
        totalTurmas: number;
        totalDisciplinas: number;
        totalUsuarios: number;
        anoLetivoAtivo: string | null;
        turmasComChamadaHoje: number;
        taxaAdesaoHoje: number;
        alunosRiscoLdb: number;
        mediaSiepe: number | null;
    };
    frequencia: {
        percentualMes: number;
        presencasMes: number;
        justificadasMes: number;
        faltasMes: number;
        percentualHoje: number;
        presencasHoje: number;
        justificadasHoje: number;
        faltasHoje: number;
    };
    turmasFrequencia: {
        turma_id: string;
        turma_nome: string;
        turno?: string | null;
        total_alunos: number;
        percentual_frequencia: number;
        percentual_siepe: number | null;
        chamada_hoje: boolean;
        alunos_risco_ldb: number;
        siepe_vinculada: boolean;
        siepe_ultima_sync: string | null;
    }[];
    tendencia30dias: {
        data: string;
        label: string;
        percentual: number;
        presentes: number;
        faltas: number;
    }[];
    buscaAtiva: {
        total: number;
        abertos: number;
        emAcompanhamento: number;
        recuperados: number;
        fechados: number;
        criticosSemContato: number;
        taxaRecuperacao: number;
        barreiras: { barreira: string; quantidade: number }[];
        casosRecentes: {
            id: string;
            aluno_nome: string;
            turma_nome: string;
            status: string;
            nivel_risco: string;
            barreira?: string | null;
            responsavel?: string | null;
            updated_at: string;
        }[];
    };
    alunosRisco: {
        aluno_id: string;
        aluno_nome: string;
        matricula?: string | null;
        turma_nome: string;
        percentual_local_mes: number | null;
        percentual_siepe: number | null;
        faltas_nj_mes: number;
        total_aulas_mes: number;
        aulas_fnj_siepe: number | null;
        recebe_pe_de_meia: boolean;
        risco_ldb: boolean;
        risco_pe_de_meia: boolean;
        busca_ativa_status?: string | null;
        busca_ativa_nivel?: string | null;
    }[];
    desempenho: {
        mediaGeral: number | null;
        totalNotas: number;
        taxaAprovacao: number | null;
        disciplinas: {
            disciplina: string;
            tipoComponente: string;
            media: number;
            alunosAbaixo6: number;
            totalAlunos: number;
            percentualAbaixo6: number;
        }[];
        evolucaoTrimestres: {
            trimestre: number;
            label: string;
            media: number;
        }[];
    };
    atestados: {
        total: number;
        aprovados: number;
        pendentes: number;
        rejeitados: number;
    };
    programasSociais: {
        bolsaFamilia: number;
        peDeMeia: number;
        peDeMeiaEmRisco: number;
        transporteEscolar: number;
        passeLivre: number;
    };
    operacao: {
        whatsbot: {
            configurado: boolean;
            autoFaltaDiaria: boolean;
            envios30d: number;
            erros30d: number;
            justificativas30d: number;
            atendimentos30d: number;
        };
        siepe: {
            ultimaSync: string | null;
            turmasSincronizadas: number;
            alunosComMapa: number;
            logsRecentes: {
                id: string;
                tipo: string;
                status: string;
                created_at: string;
            }[];
        };
        equipePorPerfil: { role: string; total: number }[];
    };
}

// =============================
// Types — Gerências
// =============================

export interface GerenciaItem {
    id: string;
    nome: string;
    sigla?: string | null;
    uf?: string | null;
    municipio?: string | null;
    ativa: boolean;
    created_at: string;
    escolas: { id: string; nome: string; status: string }[];
    usuarios: {
        id: string;
        user_id: string;
        email?: string | null;
        nome?: string | null;
        cargo: string;
        ativo: boolean;
    }[];
}

// =============================
// API Methods
// =============================

export const superAdminApi = {
    async login(
        email: string,
        password: string
    ): Promise<{ accessToken: string; user: CentralUser }> {
        const response = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password }),
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'Erro ao fazer login');
        }

        setToken(data.data.accessToken);
        if (data.data.refreshToken) {
            localStorage.setItem('superadmin_refresh', data.data.refreshToken);
        }
        if (data.data.user) {
            setStoredUser(data.data.user);
        }

        return data.data;
    },

    async getMe(): Promise<CentralUser> {
        const res = await request<{ success: boolean; data: CentralUser }>('/auth/me');
        setStoredUser(res.data);
        return res.data;
    },

    async logout(): Promise<void> {
        try {
            await request('/auth/logout', { method: 'POST' });
        } finally {
            clearToken();
        }
    },

    async getStats(): Promise<DashboardStats> {
        const res = await request<{ success: boolean; data: DashboardStats }>('/stats');
        return res.data;
    },

    async getEscolas(params?: {
        status?: string;
        search?: string;
        limit?: number;
        offset?: number;
    }): Promise<{ escolas: Escola[]; total: number }> {
        const query = new URLSearchParams();
        if (params?.status) query.set('status', params.status);
        if (params?.search) query.set('search', params.search);
        if (params?.limit) query.set('limit', String(params.limit));
        if (params?.offset) query.set('offset', String(params.offset));

        const res = await request<{
            success: boolean;
            data: Escola[];
            pagination?: { total?: number };
        }>(`/escolas?${query.toString()}`);

        const list = Array.isArray(res.data) ? res.data : [];
        return { escolas: list, total: res.pagination?.total ?? list.length };
    },

    async getEscola(id: string): Promise<Escola> {
        const res = await request<{ success: boolean; data: Escola }>(`/escolas/${id}`);
        return res.data;
    },

    async getEscolaDashboard(id: string): Promise<EscolaDashboard> {
        const res = await request<{ success: boolean; data: EscolaDashboard }>(
            `/escolas/${id}/dashboard`
        );
        return res.data;
    },

    async getRanking(params?: {
        periodo?: 'dia' | 'semana' | 'mes' | 'ano';
    }): Promise<EscolaRanking[]> {
        const query = new URLSearchParams();
        if (params?.periodo) query.set('periodo', params.periodo);

        const res = await request<{ success: boolean; data: EscolaRanking[] }>(
            `/ranking?${query.toString()}`
        );
        return res.data;
    },

    async getFrequenciaHistorica(params?: {
        meses?: number;
        escola_id?: string;
    }): Promise<FrequenciaMensal[]> {
        const query = new URLSearchParams();
        if (params?.meses) query.set('meses', String(params.meses));
        if (params?.escola_id) query.set('escola_id', params.escola_id);

        const res = await request<{ success: boolean; data: FrequenciaMensal[] }>(
            `/frequencia?${query.toString()}`
        );
        return res.data;
    },

    async aprovarEscola(id: string): Promise<void> {
        await request(`/escolas/${id}/aprovar`, { method: 'PATCH' });
    },

    async rejeitarEscola(id: string): Promise<void> {
        await request(`/escolas/${id}/rejeitar`, { method: 'PATCH' });
    },

    async setRetrospectivaEscola(id: string, liberada: boolean): Promise<void> {
        await request(`/escolas/${id}/retrospectiva`, {
            method: 'PATCH',
            body: JSON.stringify({ liberada }),
        });
    },

    async setRetrospectivaGlobal(liberada: boolean): Promise<void> {
        await request('/escolas/retrospectiva-global', {
            method: 'PATCH',
            body: JSON.stringify({ liberada }),
        });
    },

    async deleteEscola(id: string): Promise<void> {
        await request(`/escolas/${id}`, { method: 'DELETE' });
    },

    // Gerências Regionais (Super Admin)
    async getGerencias(): Promise<GerenciaItem[]> {
        const res = await request<{ success: boolean; data: GerenciaItem[] }>('/gerencias');
        return res.data;
    },

    async createGerencia(payload: {
        nome: string;
        sigla?: string;
        uf?: string;
        municipio?: string;
        escolaIds?: string[];
    }): Promise<GerenciaItem> {
        const res = await request<{ success: boolean; data: GerenciaItem }>('/gerencias', {
            method: 'POST',
            body: JSON.stringify(payload),
        });
        return res.data;
    },

    async updateGerencia(
        id: string,
        payload: { nome?: string; sigla?: string; uf?: string; municipio?: string; ativa?: boolean }
    ): Promise<void> {
        await request(`/gerencias/${id}`, {
            method: 'PATCH',
            body: JSON.stringify(payload),
        });
    },

    async deleteGerencia(id: string): Promise<void> {
        await request(`/gerencias/${id}`, { method: 'DELETE' });
    },

    async setGerenciaEscolas(id: string, escolaIds: string[]): Promise<void> {
        await request(`/gerencias/${id}/escolas`, {
            method: 'PUT',
            body: JSON.stringify({ escolaIds }),
        });
    },

    async addGerenciaUsuario(
        gerenciaId: string,
        payload: { email: string; nome?: string; cargo?: string; password?: string }
    ): Promise<{ userId: string; created: boolean }> {
        const res = await request<{ success: boolean; data: { userId: string; created: boolean } }>(
            `/gerencias/${gerenciaId}/usuarios`,
            {
                method: 'POST',
                body: JSON.stringify(payload),
            }
        );
        return res.data;
    },

    async removeGerenciaUsuario(gerenciaId: string, linkId: string): Promise<void> {
        await request(`/gerencias/${gerenciaId}/usuarios/${linkId}`, { method: 'DELETE' });
    },

    // Professores Avulsos (Super Admin)
    async getProfessoresAvulsos(params?: {
        status?: 'pendente' | 'ativo' | 'bloqueado';
        search?: string;
    }): Promise<{ success: boolean; data: ProfessorAvulsoItem[] }> {
        const qs = new URLSearchParams();
        if (params?.status) qs.set('status', params.status);
        if (params?.search) qs.set('search', params.search);
        const suffix = qs.toString() ? `?${qs}` : '';
        return request(`/professores${suffix}`);
    },

    async updateProfessorAvulsoStatus(
        userId: string,
        status: 'pendente' | 'ativo' | 'bloqueado',
        observacao?: string
    ): Promise<void> {
        await request(`/professores/${userId}/status`, {
            method: 'PATCH',
            body: JSON.stringify({ status, observacao }),
        });
    },

    async deleteProfessorAvulso(userId: string): Promise<void> {
        await request(`/professores/${userId}`, { method: 'DELETE' });
    },
};

export interface ProfessorAvulsoItem {
    id: string;
    user_id: string;
    nome: string;
    email: string;
    status: 'pendente' | 'ativo' | 'bloqueado';
    observacao?: string | null;
    aprovado_por?: string | null;
    aprovado_em?: string | null;
    criado_em: string;
    atualizado_em: string;
}
