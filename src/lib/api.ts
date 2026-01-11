/**
 * Super Admin API Client
 */

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api/v1';

let authToken: string | null = null;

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

export function clearToken() {
    authToken = null;
    localStorage.removeItem('superadmin_token');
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
        throw new Error(data.error || 'Erro na requisição');
    }

    return data;
}

// Types
export interface DashboardStats {
    totalEscolas: number;
    escolasPendentes: number;
    escolasAtivas: number;
    escolasRejeitadas: number;
    totalAlunos: number;
    totalUsuarios: number;
    totalTurmas: number;
    chamadasHoje: number;
}

export interface Escola {
    id: string;
    nome: string;
    email: string;
    telefone?: string;
    endereco?: string;
    status: 'pendente' | 'aprovada' | 'rejeitada';
    criado_em: string;
    totalAlunos?: number;
    totalTurmas?: number;
}

// API Methods
export const superAdminApi = {
    async login(email: string, password: string): Promise<{ accessToken: string; user: { id: string; email: string } }> {
        const response = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password }),
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'Erro ao fazer login');
        }

        // Save tokens
        setToken(data.data.accessToken);
        if (data.data.refreshToken) {
            localStorage.setItem('superadmin_refresh', data.data.refreshToken);
        }

        return data.data;
    },

    async logout(): Promise<void> {
        try {
            await request('/auth/logout', { method: 'POST' });
        } finally {
            clearToken();
            localStorage.removeItem('superadmin_refresh');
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
            pagination: { total: number };
        }>(`/escolas?${query.toString()}`);

        return { escolas: res.data, total: res.pagination.total };
    },

    async getEscola(id: string): Promise<Escola> {
        const res = await request<{ success: boolean; data: Escola }>(`/escolas/${id}`);
        return res.data;
    },

    async aprovarEscola(id: string): Promise<void> {
        await request(`/escolas/${id}/aprovar`, { method: 'PATCH' });
    },

    async rejeitarEscola(id: string): Promise<void> {
        await request(`/escolas/${id}/rejeitar`, { method: 'PATCH' });
    },

    async deleteEscola(id: string): Promise<void> {
        await request(`/escolas/${id}`, { method: 'DELETE' });
    },
};
