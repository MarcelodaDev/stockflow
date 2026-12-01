import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
    LayoutDashboard, CreditCard, Package, Tag, Users, FileBarChart,
    UserCog, Menu, X, LogOut, User as UserIcon,
} from 'lucide-react';
import { useAuth, ROLE_LABELS } from '../context/AuthContext';
import type { Role } from '../types';

interface NavItem {
    to: string;
    label: string;
    icon: typeof Package;
    roles?: Role[];
}

const NAV_ITEMS: NavItem[] = [
    { to: '/', label: 'Panel de Control', icon: LayoutDashboard },
    { to: '/inventario', label: 'Inventario', icon: Package },
    { to: '/ventas', label: 'Punto de Venta', icon: Tag },
    { to: '/clientes', label: 'Clientes', icon: Users },
    { to: '/tarjetas', label: 'Tarjetas', icon: CreditCard, roles: ['admin'] },
    { to: '/reportes', label: 'Reportes', icon: FileBarChart },
    { to: '/usuarios', label: 'Usuarios', icon: UserCog, roles: ['admin'] },
];

const initials = (name: string) => name.slice(0, 2).toUpperCase();

export default function AppLayout() {
    const { user, logout } = useAuth();
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [isMobile, setIsMobile] = useState(() => window.innerWidth < 768);
    const location = useLocation();

    useEffect(() => {
        const onResize = () => setIsMobile(window.innerWidth < 768);
        window.addEventListener('resize', onResize);
        return () => window.removeEventListener('resize', onResize);
    }, []);

    useEffect(() => {
        setSidebarOpen(false);
    }, [location.pathname]);

    // The route guard is the security boundary; hiding the link is just UX.
    const visibleItems = NAV_ITEMS.filter((item) => !item.roles || (user && item.roles.includes(user.role)));
    const current = [...visibleItems].sort((a, b) => b.to.length - a.to.length)
        .find((i) => location.pathname === i.to || location.pathname.startsWith(`${i.to}/`));

    return (
        <div className="relative flex h-screen overflow-hidden bg-surface-dim font-sans">
            <AnimatePresence>
                {sidebarOpen && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={() => setSidebarOpen(false)}
                        className="fixed inset-0 z-30 bg-slate-900/60 backdrop-blur-sm md:hidden"
                    />
                )}
            </AnimatePresence>

            <motion.aside
                initial={false}
                animate={{ x: sidebarOpen ? 0 : isMobile ? -300 : 0 }}
                transition={{ type: 'tween', duration: 0.2, ease: 'easeOut' }}
                className="fixed z-40 flex h-full w-72 flex-col bg-primary-600 text-white shadow-2xl md:relative md:w-64"
            >
                <div className="flex items-center justify-between border-b border-primary-500/40 p-6 pb-4 md:p-8 md:pb-4">
                    <div className="flex items-center space-x-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white shadow-lg">
                            <span className="text-xl font-bold text-primary-600">SF</span>
                        </div>
                        <span className="truncate text-xl font-bold tracking-tight">StockFlow</span>
                    </div>
                    <button
                        onClick={() => setSidebarOpen(false)}
                        className="-mr-2 p-2 text-primary-100 hover:text-white md:hidden"
                        aria-label="Cerrar menú"
                    >
                        <X size={24} />
                    </button>
                </div>

                <nav className="flex-1 space-y-1 overflow-y-auto overflow-x-hidden py-6">
                    {visibleItems.map(({ to, label, icon: Icon }) => (
                        <NavLink
                            key={to}
                            to={to}
                            end={to === '/'}
                            className={({ isActive }) =>
                                `flex w-full items-center space-x-3 px-6 py-3.5 text-left transition-colors ${
                                    isActive
                                        ? 'border-r-4 border-white bg-primary-700 font-medium text-white'
                                        : 'text-primary-100 hover:bg-white/5 hover:text-white'
                                }`
                            }
                        >
                            <Icon size={20} />
                            <span className="font-medium">{label}</span>
                        </NavLink>
                    ))}
                </nav>

                <div className="border-t border-primary-500/40 p-4 md:p-6">
                    <NavLink
                        to="/perfil"
                        className="mb-4 flex items-center space-x-3 rounded-xl px-2 py-2 transition-colors hover:bg-white/5"
                    >
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-sm font-bold text-primary-600">
                            {user ? initials(user.username) : <UserIcon size={16} />}
                        </div>
                        <div className="flex-1 overflow-hidden">
                            <p className="truncate text-sm font-medium">{user?.username}</p>
                            <p className="text-xs text-primary-200">{user ? ROLE_LABELS[user.role] : ''}</p>
                        </div>
                    </NavLink>
                    <button
                        onClick={logout}
                        className="flex w-full items-center justify-center space-x-2 rounded-xl bg-white/10 px-4 py-2 text-white transition-colors duration-200 hover:bg-red-500/20 hover:text-red-300"
                    >
                        <LogOut size={18} />
                        <span className="text-sm font-medium">Cerrar Sesión</span>
                    </button>
                </div>
            </motion.aside>

            <main className="relative w-full flex-1 overflow-y-auto bg-surface-light">
                <header className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-slate-200 bg-white/80 px-4 py-4 backdrop-blur-md md:px-8 md:py-5">
                    <div className="flex items-center space-x-3 md:space-x-4">
                        <button
                            onClick={() => setSidebarOpen(true)}
                            className="-ml-2 rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden"
                            aria-label="Abrir menú"
                        >
                            <Menu size={24} />
                        </button>
                        <h1 className="truncate text-xl font-bold tracking-tight text-slate-800 md:text-2xl">
                            {current?.label ?? 'StockFlow'}
                        </h1>
                    </div>
                    <div className="hidden whitespace-nowrap text-sm font-medium text-slate-500 sm:block">
                        {new Date().toLocaleDateString('es-EC', {
                            weekday: 'long',
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric',
                        })}
                    </div>
                </header>

                <div className="w-full max-w-full overflow-x-hidden p-4 md:p-8">
                    <AnimatePresence mode="wait">
                        <motion.div
                            key={location.pathname}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -8 }}
                            transition={{ duration: 0.18 }}
                        >
                            <Outlet />
                        </motion.div>
                    </AnimatePresence>
                </div>
            </main>
        </div>
    );
}
