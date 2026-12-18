/**
 * CentralLayout — Shell institucional da Central Regional - Chamada Diária
 *
 * Sidebar fixa no desktop + barra inferior no mobile, respeitando o perfil:
 * - super_admin: exibe também "Gerências Regionais"
 * - gerencia: exibe o nome da Gerência vinculada e escopo de suas escolas
 */

import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
    Activity,
    Building2,
    GraduationCap,
    LogOut,
    Network,
    ShieldCheck,
    Trophy,
} from 'lucide-react';
import {
    clearToken,
    getStoredUser,
    superAdminApi,
    type CentralUser,
} from '@/lib/api';

interface CentralLayoutProps {
    title: string;
    subtitle?: string;
    actions?: React.ReactNode;
    children: React.ReactNode;
}

export function CentralLayout({
    title,
    subtitle,
    actions,
    children,
}: CentralLayoutProps) {
    const location = useLocation();
    const navigate = useNavigate();
    const [user, setUser] = useState<CentralUser | null>(getStoredUser());

    useEffect(() => {
        superAdminApi
            .getMe()
            .then((me) => setUser(me))
            .catch(() => {
                // Silencioso; erro 401 já limpa o token e as páginas redirecionam
            });
    }, []);

    const isSuperAdmin = !user || user.role === 'super_admin';
    const gerenciaLabel =
        user?.role === 'gerencia' && user.gerencias?.[0]
            ? user.gerencias[0].sigla || user.gerencias[0].nome
            : 'Super Admin Global';

    const navItems = [
        { label: 'Visão Geral', path: '/', icon: Activity },
        { label: 'Escolas', path: '/escolas', icon: Building2 },
        { label: 'Ranking', path: '/ranking', icon: Trophy },
        ...(isSuperAdmin
            ? [
                  { label: 'Professores', path: '/professores', icon: GraduationCap },
                  { label: 'Gerências', path: '/gerencias', icon: Network },
              ]
            : []),
    ];

    const isActive = (path: string) => {
        if (path === '/') return location.pathname === '/';
        return location.pathname.startsWith(path);
    };

    const handleLogout = () => {
        clearToken();
        navigate('/login');
    };

    return (
        <div className="min-h-screen bg-surface flex flex-col lg:pl-64 pb-20 lg:pb-0">
            {/* Sidebar Desktop */}
            <aside className="hidden lg:flex flex-col w-64 fixed left-0 top-0 bottom-0 bg-white border-r border-slate-200/80 z-30">
                <div className="px-5 py-4 border-b border-slate-200/80">
                    <Link to="/" className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-xl border border-slate-200/80 bg-white p-1.5 shadow-sm flex items-center justify-center shrink-0">
                            <img
                                src="/pwa-192x192.png"
                                alt="Chamada Diária"
                                className="h-full w-full object-contain"
                            />
                        </div>
                        <div className="min-w-0">
                            <p className="font-headline text-sm font-extrabold text-slate-900 leading-tight truncate">
                                Central Regional
                            </p>
                            <p className="text-[11px] font-medium text-brand truncate">
                                Chamada Diária
                            </p>
                        </div>
                    </Link>
                </div>

                {/* Escopo do Usuário */}
                <div className="px-4 pt-4">
                    <div className="rounded-xl bg-brand-soft border border-brand/15 px-3 py-2.5">
                        <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-brand">
                            <ShieldCheck className="h-3.5 w-3.5" />
                            {isSuperAdmin ? 'Administração Global' : 'Gerência Regional'}
                        </div>
                        <p className="mt-0.5 truncate text-xs font-semibold text-slate-800">
                            {gerenciaLabel}
                        </p>
                    </div>
                </div>

                <nav className="flex-1 px-3 py-4 space-y-1">
                    {navItems.map((item) => {
                        const active = isActive(item.path);
                        return (
                            <Link
                                key={item.path}
                                to={item.path}
                                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                                    active
                                        ? 'bg-brand text-white shadow-sm'
                                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                                }`}
                            >
                                <item.icon className="h-4 w-4 shrink-0" />
                                <span>{item.label}</span>
                            </Link>
                        );
                    })}
                </nav>

                <div className="p-3 border-t border-slate-200/80 bg-slate-50/70 space-y-2">
                    {user?.email && (
                        <div className="px-2 py-1">
                            <p className="text-[10px] uppercase tracking-wider font-semibold text-slate-400">
                                Conectado como
                            </p>
                            <p className="truncate text-xs font-medium text-slate-700">
                                {user.email}
                            </p>
                        </div>
                    )}
                    <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-red-600 hover:bg-red-50 transition-colors"
                    >
                        <LogOut className="h-4 w-4" />
                        Sair da Central
                    </button>
                </div>
            </aside>

            {/* Top Header */}
            <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
                <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                        <div className="lg:hidden h-9 w-9 rounded-xl border border-slate-200/80 bg-white p-1.5 flex items-center justify-center shrink-0">
                            <img
                                src="/pwa-192x192.png"
                                alt="Chamada Diária"
                                className="h-full w-full object-contain"
                            />
                        </div>
                        <div className="min-w-0">
                            <h1 className="font-headline text-lg sm:text-xl font-bold text-slate-900 truncate">
                                {title}
                            </h1>
                            {subtitle && (
                                <p className="text-xs text-slate-500 truncate">{subtitle}</p>
                            )}
                        </div>
                    </div>

                    {actions && (
                        <div className="flex flex-wrap items-center gap-2">{actions}</div>
                    )}
                </div>
            </header>

            {/* Main Content */}
            <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 py-6">
                {children}
            </main>

            {/* Mobile Bottom Navigation */}
            <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-lg border-t border-slate-200/80 px-2 py-1.5 z-30">
                <div className="flex items-center justify-around">
                    {navItems.map((item) => {
                        const active = isActive(item.path);
                        return (
                            <Link
                                key={item.path}
                                to={item.path}
                                className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl ${
                                    active ? 'text-brand font-bold' : 'text-slate-400 font-medium'
                                }`}
                            >
                                <item.icon className="h-5 w-5" />
                                <span className="text-[10px]">{item.label}</span>
                            </Link>
                        );
                    })}
                    <button
                        type="button"
                        onClick={handleLogout}
                        className="flex flex-col items-center gap-0.5 px-3 py-1 text-slate-400"
                    >
                        <LogOut className="h-5 w-5" />
                        <span className="text-[10px] font-medium">Sair</span>
                    </button>
                </div>
            </nav>
        </div>
    );
}
