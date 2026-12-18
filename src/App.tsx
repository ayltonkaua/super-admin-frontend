/**
 * App — Central Regional - Chamada Diária
 */

import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { getToken } from '@/lib/api';

import { LoginPage } from '@/pages/LoginPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { EscolasPage } from '@/pages/EscolasPage';
import { RankingPage } from '@/pages/RankingPage';
import { EscolaDetailPage } from '@/pages/EscolaDetailPage';
import { GerenciasPage } from '@/pages/GerenciasPage';
import { ProfessoresAvulsosPage } from '@/pages/ProfessoresAvulsosPage';
import { ErrorBoundary } from '@/components/ErrorBoundary';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
    const token = getToken();
    if (!token) {
        return <Navigate to="/login" replace />;
    }
    return <>{children}</>;
}

export default function App() {
    return (
        <ErrorBoundary>
            <BrowserRouter>
                <Routes>
                <Route path="/login" element={<LoginPage />} />
                <Route
                    path="/"
                    element={
                        <ProtectedRoute>
                            <DashboardPage />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/escolas"
                    element={
                        <ProtectedRoute>
                            <EscolasPage />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/escolas/:id"
                    element={
                        <ProtectedRoute>
                            <EscolaDetailPage />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/ranking"
                    element={
                        <ProtectedRoute>
                            <RankingPage />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/gerencias"
                    element={
                        <ProtectedRoute>
                            <GerenciasPage />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/professores"
                    element={
                        <ProtectedRoute>
                            <ProfessoresAvulsosPage />
                        </ProtectedRoute>
                    }
                />
                    <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
            </BrowserRouter>
        </ErrorBoundary>
    );
}
