import { useState, type FormEvent } from 'react';
import { Plus, Trash2, ShieldCheck, KeyRound } from 'lucide-react';
import { api } from '../lib/apiClient';
import { useApi } from '../hooks/useApi';
import { formatDate } from '../lib/dates';
import { useAuth, ROLE_LABELS } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Button, PageHeader, Modal, DataTable, Badge, Field, Input, Select, useConfirm } from './ui';
import type { Column } from './ui/DataTable';
import type { Role, User } from '../types';

const ROLE_TONE: Record<Role, 'blue' | 'green' | 'slate'> = {
    admin: 'blue',
    vendedor: 'green',
    lectura: 'slate',
};

const ROLE_HELP: Record<Role, string> = {
    admin: 'Acceso total, incluidas tarjetas, gastos y usuarios.',
    vendedor: 'Puede gestionar ventas, clientes e inventario.',
    lectura: 'Solo consulta. No puede modificar nada.',
};

function UserForm({ onSuccess, onCancel }: { onSuccess: () => void; onCancel: () => void }) {
    const { notifyError } = useToast();
    const [form, setForm] = useState<{ username: string; password: string; role: Role }>({
        username: '',
        password: '',
        role: 'vendedor',
    });
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        if (form.username.trim().length < 3) return setError('El usuario debe tener al menos 3 caracteres');
        if (form.password.length < 8) return setError('La contraseña debe tener al menos 8 caracteres');

        setSaving(true);
        setError('');
        try {
            await api.users.create({ ...form, username: form.username.trim() });
            onSuccess();
        } catch (err) {
            notifyError(err);
            setError(err instanceof Error ? err.message : 'No se pudo crear el usuario');
        } finally {
            setSaving(false);
        }
    };

    return (
        <form onSubmit={submit} className="space-y-4">
            <Field label="Usuario" required>
                <Input
                    value={form.username}
                    onChange={(e) => setForm({ ...form, username: e.target.value })}
                    required
                    minLength={3}
                    autoComplete="off"
                />
            </Field>
            <Field label="Contraseña" required hint="Mínimo 8 caracteres">
                <Input
                    type="password"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    required
                    minLength={8}
                    autoComplete="new-password"
                />
            </Field>
            <Field label="Rol" required hint={ROLE_HELP[form.role]}>
                <Select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Role })}>
                    {(Object.keys(ROLE_LABELS) as Role[]).map((r) => (
                        <option key={r} value={r}>
                            {ROLE_LABELS[r]}
                        </option>
                    ))}
                </Select>
            </Field>

            {error && (
                <div className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700" role="alert">
                    {error}
                </div>
            )}

            <div className="flex gap-3 pt-2">
                <Button type="button" variant="secondary" onClick={onCancel} fullWidth>
                    Cancelar
                </Button>
                <Button type="submit" loading={saving} fullWidth>
                    Crear usuario
                </Button>
            </div>
        </form>
    );
}

function PasswordResetForm({ user, onSuccess, onCancel }: { user: User; onSuccess: () => void; onCancel: () => void }) {
    const { notifyError } = useToast();
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        if (password.length < 8) return setError('La contraseña debe tener al menos 8 caracteres');
        setSaving(true);
        setError('');
        try {
            await api.users.update(user.id, { password });
            onSuccess();
        } catch (err) {
            notifyError(err);
            setError(err instanceof Error ? err.message : 'No se pudo cambiar la contraseña');
        } finally {
            setSaving(false);
        }
    };

    return (
        <form onSubmit={submit} className="space-y-4">
            <p className="text-sm text-slate-500">
                Se asignará una nueva contraseña a <span className="font-semibold text-slate-800">{user.username}</span>.
            </p>
            <Field label="Nueva contraseña" required hint="Mínimo 8 caracteres">
                <Input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={8}
                    autoComplete="new-password"
                />
            </Field>

            {error && (
                <div className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700" role="alert">
                    {error}
                </div>
            )}

            <div className="flex gap-3 pt-2">
                <Button type="button" variant="secondary" onClick={onCancel} fullWidth>
                    Cancelar
                </Button>
                <Button type="submit" loading={saving} fullWidth>
                    Cambiar contraseña
                </Button>
            </div>
        </form>
    );
}

export default function UsersView() {
    const { user: current } = useAuth();
    const { notify, notifyError } = useToast();
    const confirm = useConfirm();

    const { data, loading, error, refetch } = useApi(() => api.users.list(), []);
    const [creating, setCreating] = useState(false);
    const [resetting, setResetting] = useState<User | null>(null);

    const changeRole = async (user: User, role: Role) => {
        try {
            await api.users.update(user.id, { role });
            notify(`Rol de ${user.username} actualizado a ${ROLE_LABELS[role]}`);
            refetch();
        } catch (err) {
            notifyError(err);
            refetch();
        }
    };

    const remove = async (user: User) => {
        const ok = await confirm({
            title: 'Eliminar usuario',
            message: `¿Eliminar la cuenta de "${user.username}"? Esta acción no se puede deshacer.`,
            confirmLabel: 'Eliminar',
            danger: true,
        });
        if (!ok) return;
        try {
            await api.users.remove(user.id);
            notify('Usuario eliminado');
            refetch();
        } catch (err) {
            notifyError(err);
        }
    };

    const columns: Column<User>[] = [
        {
            key: 'username',
            header: 'Usuario',
            sortable: true,
            render: (u) => (
                <div className="flex items-center gap-2">
                    <span className="font-medium text-slate-800">{u.username}</span>
                    {u.id === current?.id && <Badge tone="slate">tú</Badge>}
                </div>
            ),
        },
        {
            key: 'role',
            header: 'Rol',
            sortable: true,
            render: (u) =>
                u.id === current?.id ? (
                    <Badge tone={ROLE_TONE[u.role]}>{ROLE_LABELS[u.role]}</Badge>
                ) : (
                    <Select
                        value={u.role}
                        onChange={(e) => changeRole(u, e.target.value as Role)}
                        className="!w-auto !py-1.5 text-xs"
                        aria-label={`Rol de ${u.username}`}
                    >
                        {(Object.keys(ROLE_LABELS) as Role[]).map((r) => (
                            <option key={r} value={r}>
                                {ROLE_LABELS[r]}
                            </option>
                        ))}
                    </Select>
                ),
        },
        {
            key: 'created_at',
            header: 'Creado',
            sortable: true,
            render: (u) => <span className="text-slate-500">{formatDate(u.created_at)}</span>,
        },
        {
            key: 'actions',
            header: '',
            align: 'right',
            render: (u) => (
                <div className="flex items-center justify-end gap-1">
                    <button
                        onClick={() => setResetting(u)}
                        className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-primary-50 hover:text-primary-600"
                        aria-label="Cambiar contraseña"
                    >
                        <KeyRound size={16} />
                    </button>
                    {u.id !== current?.id && (
                        <button
                            onClick={() => remove(u)}
                            className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
                            aria-label="Eliminar"
                        >
                            <Trash2 size={16} />
                        </button>
                    )}
                </div>
            ),
        },
    ];

    return (
        <div>
            <PageHeader
                title="Usuarios"
                subtitle="Control de acceso por roles"
                actions={
                    <Button onClick={() => setCreating(true)} icon={<Plus size={18} />}>
                        Nuevo usuario
                    </Button>
                }
            />

            <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
                {(Object.keys(ROLE_LABELS) as Role[]).map((r) => (
                    <div key={r} className="rounded-xl border border-slate-100 bg-white p-4">
                        <div className="mb-1.5 flex items-center gap-2">
                            <ShieldCheck size={15} className="text-slate-400" />
                            <Badge tone={ROLE_TONE[r]}>{ROLE_LABELS[r]}</Badge>
                        </div>
                        <p className="text-xs text-slate-500">{ROLE_HELP[r]}</p>
                    </div>
                ))}
            </div>

            <DataTable
                columns={columns}
                data={data ?? []}
                rowKey={(u) => u.id}
                searchKeys={['username']}
                searchPlaceholder="Buscar usuario..."
                loading={loading}
                error={error}
                onRetry={refetch}
                emptyTitle="No hay usuarios"
            />

            <Modal open={creating} onClose={() => setCreating(false)} title="Nuevo usuario">
                <UserForm
                    onSuccess={() => {
                        setCreating(false);
                        notify('Usuario creado');
                        refetch();
                    }}
                    onCancel={() => setCreating(false)}
                />
            </Modal>

            <Modal open={!!resetting} onClose={() => setResetting(null)} title="Cambiar contraseña">
                {resetting && (
                    <PasswordResetForm
                        user={resetting}
                        onSuccess={() => {
                            setResetting(null);
                            notify('Contraseña actualizada');
                        }}
                        onCancel={() => setResetting(null)}
                    />
                )}
            </Modal>
        </div>
    );
}
