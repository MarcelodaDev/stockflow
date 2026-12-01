import { useState } from 'react';
import { Plus, Pencil, Trash2, PackagePlus, History } from 'lucide-react';
import { api } from '../lib/apiClient';
import { useApi } from '../hooks/useApi';
import { formatMoney, unitProfit } from '../lib/money';
import { formatDate } from '../lib/dates';
import { useAuth, CAN_WRITE } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Button, PageHeader, Modal, DataTable, Badge, useConfirm, Spinner, EmptyState } from './ui';
import type { Column } from './ui/DataTable';
import ProductForm from './forms/ProductForm';
import RestockForm from './forms/RestockForm';
import type { Product } from '../types';

function StockHistory({ product }: { product: Product }) {
    const { data, loading, refetch } = useApi(() => api.products.stockHistory(product.id), [product.id]);
    const { notify, notifyError } = useToast();
    const confirm = useConfirm();
    const { can } = useAuth();

    const remove = async (id: number) => {
        const ok = await confirm({
            title: 'Eliminar entrada de stock',
            message: 'Se revertirá el stock y el cupo de la tarjeta asociada.',
            confirmLabel: 'Eliminar',
            danger: true,
        });
        if (!ok) return;
        try {
            await api.products.removeStockEntry(id);
            notify('Entrada eliminada');
            refetch();
        } catch (err) {
            notifyError(err);
        }
    };

    if (loading) return <Spinner />;
    if (!data?.length) return <EmptyState title="Sin compras registradas" />;

    return (
        <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-100">
            {data.map((entry) => (
                <li key={entry.id} className="flex items-center justify-between gap-3 p-3">
                    <div className="min-w-0">
                        <p className="font-medium text-slate-800">{entry.quantity} unidades</p>
                        <p className="text-xs text-slate-500">
                            {formatDate(entry.purchase_date)} ·{' '}
                            {entry.card_name ? `${entry.card_name} (${entry.card_bank})` : 'Efectivo'}
                        </p>
                    </div>
                    <div className="flex items-center gap-3">
                        <span className="font-semibold text-slate-700">{formatMoney(entry.amount)}</span>
                        {can('admin') && (
                            <button
                                onClick={() => remove(entry.id)}
                                className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
                                aria-label="Eliminar entrada"
                            >
                                <Trash2 size={15} />
                            </button>
                        )}
                    </div>
                </li>
            ))}
        </ul>
    );
}

export default function InventoryView() {
    const { can } = useAuth();
    const { notify, notifyError } = useToast();
    const confirm = useConfirm();

    const { data, loading, error, refetch } = useApi(() => api.products.list(), []);
    const [creating, setCreating] = useState(false);
    const [editing, setEditing] = useState<Product | null>(null);
    const [restocking, setRestocking] = useState<Product | null>(null);
    const [historyOf, setHistoryOf] = useState<Product | null>(null);

    const canWrite = can(...CAN_WRITE);
    const isAdmin = can('admin');

    const remove = async (product: Product) => {
        const ok = await confirm({
            title: 'Eliminar producto',
            message: `¿Eliminar "${product.name}"? Si tiene ventas registradas no será posible.`,
            confirmLabel: 'Eliminar',
            danger: true,
        });
        if (!ok) return;
        try {
            await api.products.remove(product.id);
            notify('Producto eliminado');
            refetch();
        } catch (err) {
            notifyError(err);
        }
    };

    const columns: Column<Product>[] = [
        {
            key: 'name',
            header: 'Producto',
            sortable: true,
            render: (p) => (
                <div>
                    <p className="font-medium text-slate-800">{p.name}</p>
                    <p className="text-xs text-slate-500">{[p.brand, p.category].filter(Boolean).join(' · ') || '—'}</p>
                </div>
            ),
        },
        {
            key: 'stock',
            header: 'Stock',
            sortable: true,
            align: 'center',
            render: (p) => (
                <Badge tone={p.stock === 0 ? 'red' : p.stock <= 5 ? 'yellow' : 'green'}>{p.stock} u.</Badge>
            ),
        },
        {
            key: 'purchase_price',
            header: 'Costo',
            sortable: true,
            align: 'right',
            render: (p) => formatMoney(p.purchase_price),
        },
        {
            key: 'sale_price',
            header: 'Venta',
            sortable: true,
            align: 'right',
            render: (p) => <span className="font-semibold text-slate-800">{formatMoney(p.sale_price)}</span>,
        },
        {
            key: 'margin',
            header: 'Ganancia u.',
            sortable: true,
            align: 'right',
            value: (p) => unitProfit(p),
            render: (p) => <span className="font-medium text-emerald-600">{formatMoney(unitProfit(p))}</span>,
        },
        {
            key: 'total',
            header: 'Valor stock',
            sortable: true,
            align: 'right',
            value: (p) => p.stock * p.purchase_price,
            render: (p) => formatMoney(p.stock * p.purchase_price),
        },
        {
            key: 'actions',
            header: '',
            align: 'right',
            render: (p) => (
                <div className="flex items-center justify-end gap-1">
                    <button
                        onClick={() => setHistoryOf(p)}
                        className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                        aria-label="Historial de compras"
                    >
                        <History size={16} />
                    </button>
                    {isAdmin && (
                        <button
                            onClick={() => setRestocking(p)}
                            className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-emerald-50 hover:text-emerald-600"
                            aria-label="Reabastecer"
                        >
                            <PackagePlus size={16} />
                        </button>
                    )}
                    {canWrite && (
                        <>
                            <button
                                onClick={() => setEditing(p)}
                                className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-primary-50 hover:text-primary-600"
                                aria-label="Editar"
                            >
                                <Pencil size={16} />
                            </button>
                            <button
                                onClick={() => remove(p)}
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

    const categories = [...new Set((data ?? []).map((p) => p.category).filter(Boolean))];

    return (
        <div>
            <PageHeader
                title="Inventario"
                subtitle={data ? `${data.length} productos · ${data.reduce((s, p) => s + p.stock, 0)} unidades` : undefined}
                actions={
                    canWrite && (
                        <Button onClick={() => setCreating(true)} icon={<Plus size={18} />}>
                            Nuevo producto
                        </Button>
                    )
                }
            />

            <datalist id="categorias">
                {categories.map((c) => (
                    <option key={c} value={c ?? ''} />
                ))}
            </datalist>

            <DataTable
                columns={columns}
                data={data ?? []}
                rowKey={(p) => p.id}
                searchKeys={['name', 'brand', 'category']}
                searchPlaceholder="Buscar producto, marca o categoría..."
                loading={loading}
                error={error}
                onRetry={refetch}
                emptyTitle="No hay productos"
                emptyDescription={canWrite ? 'Crea tu primer producto para empezar.' : undefined}
            />

            <Modal open={creating} onClose={() => setCreating(false)} title="Nuevo producto">
                <ProductForm
                    onSuccess={() => {
                        setCreating(false);
                        notify('Producto creado');
                        refetch();
                    }}
                    onCancel={() => setCreating(false)}
                />
            </Modal>

            <Modal open={!!editing} onClose={() => setEditing(null)} title="Editar producto">
                {editing && (
                    <ProductForm
                        product={editing}
                        onSuccess={() => {
                            setEditing(null);
                            notify('Producto actualizado');
                            refetch();
                        }}
                        onCancel={() => setEditing(null)}
                    />
                )}
            </Modal>

            <Modal open={!!restocking} onClose={() => setRestocking(null)} title="Reabastecer producto">
                {restocking && (
                    <RestockForm
                        product={restocking}
                        onSuccess={() => {
                            setRestocking(null);
                            notify('Compra registrada y stock actualizado');
                            refetch();
                        }}
                        onCancel={() => setRestocking(null)}
                    />
                )}
            </Modal>

            <Modal
                open={!!historyOf}
                onClose={() => setHistoryOf(null)}
                title="Historial de compras"
                subtitle={historyOf?.name}
                size="lg"
            >
                {historyOf && <StockHistory product={historyOf} />}
            </Modal>
        </div>
    );
}
