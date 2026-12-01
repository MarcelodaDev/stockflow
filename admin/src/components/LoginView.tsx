import { useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Lock, User, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Button, Field, Input } from './ui';

const DEMO_ACCOUNTS = [
    { username: 'admin', password: 'admin123', label: 'Administrador' },
    { username: 'vendedor', password: 'vendedor123', label: 'Vendedor' },
    { username: 'demo', password: 'demo123', label: 'Solo lectura' },
];

export default function LoginView() {
    const { login, status } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    if (status === 'authenticated') {
        const from = (location.state as { from?: Location })?.from?.pathname ?? '/';
        return <Navigate to={from} replace />;
    }

    const submit = async (e: FormEvent, creds?: { username: string; password: string }) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            await login(creds?.username ?? username, creds?.password ?? password);
            navigate('/', { replace: true });
        } catch (err) {
            setError(err instanceof Error ? err.message : 'No se pudo iniciar sesión');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="relative flex min-h-screen items-center justify-center bg-surface-dim p-4">
            <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
                <div className="absolute left-[-10%] top-[-10%] h-[40%] w-[40%] rounded-full bg-primary-500/20 blur-3xl" />
                <div className="absolute bottom-[-10%] right-[-10%] h-[40%] w-[40%] rounded-full bg-primary-400/20 blur-3xl" />
            </div>

            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
                className="relative z-10 w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl"
            >
                <div className="p-8 sm:p-10">
                    <div className="mb-8 flex justify-center">
                        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-600 shadow-lg shadow-primary-500/30">
                            <span className="text-2xl font-bold text-white">SF</span>
                        </div>
                    </div>

                    <h2 className="mb-2 text-center text-3xl font-bold text-slate-800">StockFlow</h2>
                    <p className="mb-8 text-center text-slate-500">Sistema de gestión de inventario y ventas</p>

                    {error && (
                        <motion.div
                            initial={{ opacity: 0, y: -6 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="mb-6 flex items-start gap-3 rounded-xl bg-red-50 p-4 text-red-700"
                            role="alert"
                        >
                            <AlertCircle size={20} className="mt-0.5 shrink-0" />
                            <span className="text-sm font-medium">{error}</span>
                        </motion.div>
                    )}

                    <form onSubmit={submit} className="space-y-5">
                        <Field label="Usuario">
                            <div className="relative">
                                <User size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                                <Input
                                    type="text"
                                    required
                                    autoComplete="username"
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                    className="pl-11"
                                    placeholder="admin"
                                />
                            </div>
                        </Field>

                        <Field label="Contraseña">
                            <div className="relative">
                                <Lock size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                                <Input
                                    type="password"
                                    required
                                    autoComplete="current-password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="pl-11"
                                    placeholder="••••••••"
                                />
                            </div>
                        </Field>

                        <Button type="submit" fullWidth loading={loading} className="!py-3.5">
                            Iniciar Sesión
                        </Button>
                    </form>
                </div>

                <div className="border-t border-slate-100 bg-slate-50 p-5">
                    <p className="mb-3 text-center text-xs font-semibold uppercase tracking-wide text-slate-400">
                        Cuentas de demostración
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                        {DEMO_ACCOUNTS.map((acc) => (
                            <button
                                key={acc.username}
                                type="button"
                                onClick={(e) => submit(e, acc)}
                                disabled={loading}
                                className="rounded-lg bg-white px-2 py-2 text-xs font-medium text-slate-600 ring-1 ring-slate-200 transition-colors hover:bg-primary-50 hover:text-primary-700 hover:ring-primary-200 disabled:opacity-50"
                            >
                                {acc.label}
                            </button>
                        ))}
                    </div>
                </div>
            </motion.div>
        </div>
    );
}
