/**
 * App - Super Admin Frontend
 */

import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { getToken } from '@/lib/api';

import { LoginPage } from '@/pages/LoginPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { EscolasPage } from '@/pages/EscolasPage';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
    const token = getToken();
    if (!token) {
        return <Navigate to="/login" replace />;
    }
    return <>{children}</>;
}

export default function App() {
    return (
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
                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
        </BrowserRouter>
    );
}
