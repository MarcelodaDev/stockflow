import { useState, type FormEvent } from 'react';
import { ShieldCheck, CalendarDays } from 'lucide-react';
import { api } from '../lib/apiClient';
import { formatDate } from '../lib/dates';
import { useAuth, ROLE_LABELS } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Button, PageHeader, Card, Badge, Field, Input } from './ui';

export default function ProfileView() {
    const { user } = useAuth();
    const { notify, notifyError } = useToast();

    const [current, setCurrent] = useState('');
    const [next, setNext] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);

    if (!user) return null;

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        if (next.length < 8) return setError('La nueva contraseña debe tener al menos 8 caracteres');
        if (next !== confirmPassword) return setError('Las contraseñas no coinciden');
        if (next === current) return setError('La nueva contraseña debe ser distinta de la actual');

        setSaving(true);
        setError('');
        try {
            await api.auth.changePassword(current, next);
            notify('Contraseña actualizada correctamente');
            setCurrent('');
            setNext('');
            setConfirmPassword('');
        } catch (err) {
            notifyError(err);
            setError(err instanceof Error ? err.message : 'No se pudo cambiar la contraseña');
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="max-w-3xl">
            <PageHeader title="Mi perfil" subtitle="Datos de tu cuenta y seguridad" />

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Card>
                    <div className="mb-4 flex items-center gap-3">
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-600 text-lg font-bold text-white">
                            {user.username.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                            <p className="font-bold text-slate-800">{user.username}</p>
                            <Badge tone="blue">{ROLE_LABELS[user.role]}</Badge>
                        </div>
                    </div>

                    <dl className="space-y-3 border-t border-slate-100 pt-4 text-sm">
                        <div className="flex items-center gap-2">
                            <ShieldCheck size={15} className="text-slate-400" />
                            <dt className="text-slate-500">Rol</dt>
                            <dd className="ml-auto font-medium text-slate-700">{ROLE_LABELS[user.role]}</dd>
                        </div>
                        <div className="flex items-center gap-2">
                            <CalendarDays size={15} className="text-slate-400" />
                            <dt className="text-slate-500">Cuenta creada</dt>
                            <dd className="ml-auto font-medium text-slate-700">{formatDate(user.created_at)}</dd>
                        </div>
                    </dl>
                </Card>

                <Card>
                    <h3 className="mb-1 font-bold text-slate-800">Cambiar contraseña</h3>
                    <p className="mb-4 text-sm text-slate-500">Necesitas tu contraseña actual para confirmarlo.</p>

                    <form onSubmit={submit} className="space-y-4">
                        <Field label="Contraseña actual" required>
                            <Input
                                type="password"
                                value={current}
                                onChange={(e) => setCurrent(e.target.value)}
                                required
                                autoComplete="current-password"
                            />
                        </Field>
                        <Field label="Nueva contraseña" required hint="Mínimo 8 caracteres">
                            <Input
                                type="password"
                                value={next}
                                onChange={(e) => setNext(e.target.value)}
                                required
                                minLength={8}
                                autoComplete="new-password"
                            />
                        </Field>
                        <Field label="Confirmar nueva contraseña" required>
                            <Input
                                type="password"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                required
                                autoComplete="new-password"
                            />
                        </Field>

                        {error && (
                            <div className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700" role="alert">
                                {error}
                            </div>
                        )}

                        <Button type="submit" loading={saving} fullWidth>
                            Actualizar contraseña
                        </Button>
                    </form>
                </Card>
            </div>
        </div>
    );
}
