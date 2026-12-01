import { useState, type FormEvent } from 'react';
import { Plus, Pencil, Trash2, Phone } from 'lucide-react';
import { api } from '../lib/apiClient';
import { useApi } from '../hooks/useApi';
import { useAuth, CAN_WRITE } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Button, PageHeader, Modal, DataTable, Field, Input, Textarea, useConfirm } from './ui';
import type { Column } from './ui/DataTable';
import type { Client } from '../types';

function ClientForm({ client, onSuccess, onCancel }: { client?: Client; onSuccess: () => void; onCancel: () => void }) {
    const { notifyError } = useToast();
    const [form, setForm] = useState({
        name: client?.name ?? '',
        contact: client?.contact ?? '',
        notes: client?.notes ?? '',
    });
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        if (!form.name.trim()) return setError('El nombre es obligatorio');

        setSaving(true);
        setError('');
        try {
            if (client) await api.clients.update(client.id, form);
            else await api.clients.create(form);
            onSuccess();
        } catch (err) {
            notifyError(err);
            setError(err instanceof Error ? err.message : 'No se pudo guardar el cliente');
        } finally {
            setSaving(false);
        }
    };

    return (
        <form onSubmit={submit} className="space-y-4">
            <Field label="Nombre" required>
                <Input
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    required
                    maxLength={120}
                />
            </Field>
            <Field label="Contacto" hint="Teléfono o correo">
                <Input
                    value={form.contact ?? ''}
                    onChange={(e) => setForm({ ...form, contact: e.target.value })}
                    maxLength={80}
                />
            </Field>
            <Field label="Notas">
                <Textarea
                    rows={3}
                    value={form.notes ?? ''}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    maxLength={400}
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
                    {client ? 'Guardar cambios' : 'Crear cliente'}
                </Button>
            </div>
        </form>
    );
}

export default function ClientsView() {
    const { can } = useAuth();
    const { notify, notifyError } = useToast();
    const confirm = useConfirm();

    const { data, loading, error, refetch } = useApi(() => api.clients.list(), []);
    const [creating, setCreating] = useState(false);
    const [editing, setEditing] = useState<Client | null>(null);

    const canWrite = can(...CAN_WRITE);

    const remove = async (client: Client) => {
        const ok = await confirm({
            title: 'Eliminar cliente',
            message: `¿Eliminar a "${client.name}"? Si tiene ventas asociadas no será posible.`,
            confirmLabel: 'Eliminar',
            danger: true,
        });
        if (!ok) return;
        try {
            await api.clients.remove(client.id);
            notify('Cliente eliminado');
            refetch();
        } catch (err) {
            notifyError(err);
        }
    };

    const columns: Column<Client>[] = [
        {
            key: 'name',
            header: 'Cliente',
            sortable: true,
            render: (c) => <span className="font-medium text-slate-800">{c.name}</span>,
        },
        {
            key: 'contact',
            header: 'Contacto',
            render: (c) =>
                c.contact ? (
                    <span className="inline-flex items-center gap-1.5 text-slate-600">
                        <Phone size={13} className="text-slate-400" />
                        {c.contact}
                    </span>
                ) : (
                    <span className="text-slate-400">—</span>
                ),
        },
        {
            key: 'notes',
            header: 'Notas',
            render: (c) => <span className="text-slate-500">{c.notes || '—'}</span>,
        },
        {
            key: 'actions',
            header: '',
            align: 'right',
            render: (c) =>
                canWrite && (
                    <div className="flex items-center justify-end gap-1">
                        <button
                            onClick={() => setEditing(c)}
                            className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-primary-50 hover:text-primary-600"
                            aria-label="Editar"
                        >
                            <Pencil size={16} />
                        </button>
                        <button
                            onClick={() => remove(c)}
                            className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
                            aria-label="Eliminar"
                        >
                            <Trash2 size={16} />
                        </button>
                    </div>
                ),
        },
    ];

    return (
        <div>
            <PageHeader
                title="Clientes"
                subtitle={data ? `${data.length} registrados` : undefined}
                actions={
                    canWrite && (
                        <Button onClick={() => setCreating(true)} icon={<Plus size={18} />}>
                            Nuevo cliente
                        </Button>
                    )
                }
            />

            <DataTable
                columns={columns}
                data={data ?? []}
                rowKey={(c) => c.id}
                searchKeys={['name', 'contact', 'notes']}
                searchPlaceholder="Buscar cliente..."
                loading={loading}
                error={error}
                onRetry={refetch}
                emptyTitle="No hay clientes"
                emptyDescription={canWrite ? 'Agrega tu primer cliente.' : undefined}
            />

            <Modal open={creating} onClose={() => setCreating(false)} title="Nuevo cliente">
                <ClientForm
                    onSuccess={() => {
                        setCreating(false);
                        notify('Cliente creado');
                        refetch();
                    }}
                    onCancel={() => setCreating(false)}
                />
            </Modal>

            <Modal open={!!editing} onClose={() => setEditing(null)} title="Editar cliente">
                {editing && (
                    <ClientForm
                        client={editing}
                        onSuccess={() => {
                            setEditing(null);
                            notify('Cliente actualizado');
                            refetch();
                        }}
                        onCancel={() => setEditing(null)}
                    />
                )}
            </Modal>
        </div>
    );
}
