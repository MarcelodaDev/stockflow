import { useState } from 'react';
import { Plus, Pencil, Trash2, Eye, Truck, Store } from 'lucide-react';
import { api } from '../lib/apiClient';
import { useApi } from '../hooks/useApi';
import { formatMoney } from '../lib/money';
import { formatDateTime } from '../lib/dates';
import { useAuth, CAN_WRITE } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Button, PageHeader, Modal, DataTable, Badge, useConfirm } from './ui';
import type { Column } from './ui/DataTable';
import SaleForm from './forms/SaleForm';
import type { Sale } from '../types';

export default function SalesView() {
    const { can } = useAuth();
    const { notify, notifyError } = useToast();
    const confirm = useConfirm();

    const [page, setPage] = useState(1);
    const [creating, setCreating] = useState(false);
    const [editing, setEditing] = useState<Sale | null>(null);
    const [viewing, setViewing] = useState<Sale | null>(null);

    const { data, loading, error, refetch } = useApi(() => api.sales.list({ page, limit: 15 }), [page]);
    const canWrite = can(...CAN_WRITE);

    const remove = async (sale: Sale) => {
        const ok = await confirm({
            title: 'Eliminar venta',
            message: `Se eliminará la venta #${sale.id} y el stock de los productos será restaurado.`,
            confirmLabel: 'Eliminar',
            danger: true,
        });
        if (!ok) return;
        try {
            await api.sales.remove(sale.id);
            notify('Venta eliminada y stock restaurado');
            refetch();
        } catch (err) {
            notifyError(err);
        }
    };

    const columns: Column<Sale>[] = [
        {
            key: 'sale_date',
            header: 'Fecha',
            sortable: true,
            render: (s) => <span className="whitespace-nowrap text-slate-600">{formatDateTime(s.sale_date)}</span>,
        },
        {
            key: 'client_name',
            header: 'Cliente',
            sortable: true,
            render: (s) => s.client_name ?? <span className="text-slate-400">Venta libre</span>,
        },
        {
            key: 'items',
            header: 'Productos',
            render: (s) => (
                <span className="text-slate-600">
                    {s.items.length === 1 ? s.items[0].product_name : `${s.items.length} productos`}
                </span>
            ),
        },
        {
            key: 'shipping',
            header: 'Entrega',
            render: (s) =>
                s.shipping_details ? (
                    <Badge tone="blue">
                        <Truck size={11} /> {s.shipping_details.type}
                    </Badge>
                ) : (
                    <Badge tone="slate">
                        <Store size={11} /> Persona
                    </Badge>
                ),
        },
        {
            key: 'total_price',
            header: 'Total',
            sortable: true,
            align: 'right',
            render: (s) => <span className="font-semibold text-slate-800">{formatMoney(s.total_price)}</span>,
        },
        {
            key: 'profit',
            header: 'Ganancia',
            sortable: true,
            align: 'right',
            render: (s) => <span className="font-medium text-emerald-600">{formatMoney(s.profit)}</span>,
        },
        {
            key: 'actions',
            header: '',
            align: 'right',
            render: (s) => (
                <div className="flex items-center justify-end gap-1">
                    <button
                        onClick={() => setViewing(s)}
                        className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                        aria-label="Ver detalle"
                    >
                        <Eye size={16} />
                    </button>
                    {canWrite && (
                        <>
                            <button
                                onClick={() => setEditing(s)}
                                className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-primary-50 hover:text-primary-600"
                                aria-label="Editar"
                            >
                                <Pencil size={16} />
                            </button>
                            <button
                                onClick={() => remove(s)}
                                className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
                                aria-label="Eliminar"
                            >
                                <Trash2 size={16} />
                            </button>
                        </>
                    )}
                </div>
            ),
        },
    ];

    return (
        <div>
            <PageHeader
                title="Punto de Venta"
                subtitle="Registro histórico de ventas"
                actions={
                    canWrite && (
                        <Button onClick={() => setCreating(true)} icon={<Plus size={18} />}>
                            Nueva venta
                        </Button>
                    )
                }
            />

            <DataTable
                columns={columns}
                data={data?.data ?? []}
                rowKey={(s) => s.id}
                loading={loading}
                error={error}
                onRetry={refetch}
                searchPlaceholder="Buscar por cliente o descripción..."
                emptyTitle="Aún no hay ventas registradas"
                emptyDescription={canWrite ? 'Registra tu primera venta para verla aquí.' : undefined}
                pagination={
                    data ? { page: data.page, total: data.total, limit: data.limit, onPageChange: setPage } : undefined
                }
            />

            <Modal open={creating} onClose={() => setCreating(false)} title="Nueva venta" size="xl">
                <SaleForm
                    mode="create"
                    onSuccess={() => {
                        setCreating(false);
                        notify('Venta registrada correctamente');
                        refetch();
                    }}
                    onCancel={() => setCreating(false)}
                />
            </Modal>

            <Modal open={!!editing} onClose={() => setEditing(null)} title={`Editar venta #${editing?.id ?? ''}`} size="xl">
                {editing && (
                    <SaleForm
                        mode="edit"
                        sale={editing}
                        onSuccess={() => {
                            setEditing(null);
                            notify('Venta actualizada');
                            refetch();
                        }}
                        onCancel={() => setEditing(null)}
                    />
                )}
            </Modal>

            <Modal
                open={!!viewing}
                onClose={() => setViewing(null)}
                title={`Venta #${viewing?.id ?? ''}`}
                subtitle={viewing ? formatDateTime(viewing.sale_date) : undefined}
                size="lg"
            >
                {viewing && (
                    <div className="space-y-5">
                        <div className="grid grid-cols-2 gap-4 text-sm">
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Cliente</p>
                                <p className="mt-1 font-medium text-slate-800">{viewing.client_name ?? 'Venta libre'}</p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Descripción</p>
                                <p className="mt-1 text-slate-600">{viewing.description || '—'}</p>
                            </div>
                        </div>

                        <div>
                            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Productos</p>
                            <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-100">
                                {viewing.items.map((item) => (
                                    <li key={item.id} className="flex items-center justify-between gap-3 p-3">
                                        <div>
                                            <p className="font-medium text-slate-800">{item.product_name}</p>
                                            <p className="text-xs text-slate-500">
                                                {item.quantity} × {formatMoney(item.unit_price)}
                                            </p>
                                        </div>
                                        <span className="font-semibold text-slate-800">
                                            {formatMoney(item.unit_price * item.quantity)}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        {viewing.shipping_details && (
                            <div className="rounded-xl bg-primary-50/50 p-4">
                                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-primary-700">
                                    {viewing.shipping_details.type}
                                </p>
                                <dl className="grid grid-cols-2 gap-2 text-sm">
                                    {Object.entries(viewing.shipping_details)
                                        .filter(([k, v]) => k !== 'type' && v)
                                        .map(([k, v]) => (
                                            <div key={k}>
                                                <dt className="text-xs capitalize text-slate-400">{k}</dt>
                                                <dd className="text-slate-700">{String(v)}</dd>
                                            </div>
                                        ))}
                                </dl>
                            </div>
                        )}

                        <div className="flex justify-between rounded-xl bg-slate-50 p-4">
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Ganancia</p>
                                <p className="text-lg font-bold text-emerald-600">{formatMoney(viewing.profit)}</p>
                            </div>
                            <div className="text-right">
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Total</p>
                                <p className="text-2xl font-black text-slate-800">{formatMoney(viewing.total_price)}</p>
                            </div>
                        </div>
                    </div>
                )}
            </Modal>
        </div>
    );
}
