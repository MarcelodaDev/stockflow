import { useMemo, useState, type FormEvent } from 'react';
import { Plus, Trash2, ShoppingCart, User } from 'lucide-react';
import { api } from '../../lib/apiClient';
import { useApi } from '../../hooks/useApi';
import { unitProfit, formatMoney } from '../../lib/money';
import { useToast } from '../../context/ToastContext';
import { Button, Field, Input, Select, Spinner, ErrorState } from '../ui';
import SaleShippingFields, { EMPTY_SHIPPING, type ShippingForm, type ShippingType } from './SaleShippingFields';
import type { Product, Sale } from '../../types';

interface CartItem {
    product_id: number;
    quantity: number;
}

interface Props {
    mode: 'create' | 'edit';
    sale?: Sale;
    onSuccess: () => void;
    onCancel: () => void;
}

function initialShipping(sale?: Sale): { type: ShippingType; form: ShippingForm } {
    const d = sale?.shipping_details;
    if (!d?.type) return { type: 'Ninguno', form: EMPTY_SHIPPING };
    const type = (d.type === 'Envío' || d.type === 'Entrega' ? d.type : 'Ninguno') as ShippingType;
    return {
        type,
        form: {
            address: d.address ?? '',
            phone: d.phone ?? '',
            courier: d.courier ?? '',
            name: d.name ?? '',
            dni: d.dni ?? '',
            city: d.city ?? '',
        },
    };
}

export default function SaleForm({ mode, sale, onSuccess, onCancel }: Props) {
    const { notifyError } = useToast();
    const initial = useMemo(() => initialShipping(sale), [sale]);

    const products = useApi(() => api.products.list(), []);
    const clients = useApi(() => api.clients.list(), []);

    const [cartItems, setCartItems] = useState<CartItem[]>(
        () => sale?.items.map((i) => ({ product_id: i.product_id, quantity: i.quantity })) ?? []
    );
    const [selectedProduct, setSelectedProduct] = useState('');
    const [selectedQty, setSelectedQty] = useState(1);
    const [clientId, setClientId] = useState(sale?.client_id ? String(sale.client_id) : '');
    const [description, setDescription] = useState(sale?.description ?? '');
    const [shippingType, setShippingType] = useState<ShippingType>(initial.type);
    const [shipping, setShipping] = useState<ShippingForm>(initial.form);
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    // In edit mode the backend restores the original quantities before applying the
    // new ones, so those units are available again. Passing an empty list (create
    // mode) collapses this to plain `stock - inCart`.
    const originalItems = mode === 'edit' ? (sale?.items ?? []) : [];

    const getProduct = (id: number) => products.data?.find((p) => p.id === id);

    const availableStock = (productId: number, excludeIndex = -1) => {
        const product = getProduct(productId);
        if (!product) return 0;
        const restored = originalItems
            .filter((i) => i.product_id === productId)
            .reduce((s, i) => s + i.quantity, 0);
        const inCart = cartItems
            .filter((ci, idx) => idx !== excludeIndex && ci.product_id === productId)
            .reduce((s, ci) => s + ci.quantity, 0);
        return product.stock + restored - inCart;
    };

    // Filtering at render (not at fetch) is what lets edit mode keep showing a
    // sold-out product that is already part of the sale.
    const selectableProducts = (products.data ?? []).filter(
        (p) => availableStock(p.id) > 0 || cartItems.some((ci) => ci.product_id === p.id)
    );

    const totals = cartItems.reduce(
        (acc, item) => {
            const product = getProduct(item.product_id);
            if (!product) return acc;
            return {
                total: acc.total + product.sale_price * item.quantity,
                profit: acc.profit + unitProfit(product) * item.quantity,
            };
        },
        { total: 0, profit: 0 }
    );

    const addToCart = () => {
        const productId = Number(selectedProduct);
        if (!productId || selectedQty <= 0) return;

        const existingIndex = cartItems.findIndex((ci) => ci.product_id === productId);
        const available = availableStock(productId);

        if (selectedQty > available) {
            const product = getProduct(productId);
            setError(`Stock insuficiente para "${product?.name}". Disponible: ${available}`);
            return;
        }

        // Adding the same product twice used to create duplicate rows for one product.
        if (existingIndex >= 0) {
            setCartItems((prev) =>
                prev.map((ci, i) => (i === existingIndex ? { ...ci, quantity: ci.quantity + selectedQty } : ci))
            );
        } else {
            setCartItems((prev) => [...prev, { product_id: productId, quantity: selectedQty }]);
        }

        setSelectedProduct('');
        setSelectedQty(1);
        setError('');
    };

    const updateQty = (index: number, quantity: number) => {
        if (quantity <= 0) return;
        const item = cartItems[index];
        const available = availableStock(item.product_id, index);
        if (quantity > available) {
            setError(`Stock insuficiente. Disponible: ${available}`);
            return;
        }
        setCartItems((prev) => prev.map((ci, i) => (i === index ? { ...ci, quantity } : ci)));
        setError('');
    };

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        if (cartItems.length === 0) {
            setError('Agrega al menos un producto a la venta');
            return;
        }

        setSubmitting(true);
        setError('');

        const payload = {
            client_id: clientId ? Number(clientId) : null,
            description: description || null,
            shipping_details: shippingType === 'Ninguno' ? null : { type: shippingType, ...shipping },
            items: cartItems,
        };

        try {
            if (mode === 'edit' && sale) {
                await api.sales.update(sale.id, payload);
            } else {
                await api.sales.create(payload);
            }
            onSuccess();
        } catch (err) {
            notifyError(err);
            setError(err instanceof Error ? err.message : 'No se pudo guardar la venta');
        } finally {
            setSubmitting(false);
        }
    };

    if (products.loading || clients.loading) return <Spinner />;
    if (products.error) return <ErrorState message={products.error} onRetry={products.refetch} />;

    return (
        <form onSubmit={submit} className="space-y-6">
            <div className="rounded-2xl border border-slate-100 bg-slate-50/60 p-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto_auto] sm:items-end">
                    <Field label="Producto">
                        <Select value={selectedProduct} onChange={(e) => setSelectedProduct(e.target.value)}>
                            <option value="">Selecciona un producto...</option>
                            {selectableProducts.map((p: Product) => (
                                <option key={p.id} value={p.id}>
                                    {p.name} — {formatMoney(p.sale_price)} ({availableStock(p.id)} disp.)
                                </option>
                            ))}
                        </Select>
                    </Field>
                    <Field label="Cantidad">
                        <Input
                            type="number"
                            min={1}
                            value={selectedQty}
                            onChange={(e) => setSelectedQty(Number(e.target.value))}
                            className="w-24"
                        />
                    </Field>
                    <Button type="button" onClick={addToCart} icon={<Plus size={16} />} disabled={!selectedProduct}>
                        Agregar
                    </Button>
                </div>
            </div>

            {error && (
                <div className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700" role="alert">
                    {error}
                </div>
            )}

            <div>
                <div className="mb-3 flex items-center gap-2 text-slate-700">
                    <ShoppingCart size={18} />
                    <h4 className="font-semibold">Productos en la venta</h4>
                </div>
                {cartItems.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-sm text-slate-400">
                        Aún no has agregado productos
                    </p>
                ) : (
                    <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-100">
                        {cartItems.map((item, index) => {
                            const product = getProduct(item.product_id);
                            if (!product) return null;
                            return (
                                <li key={`${item.product_id}-${index}`} className="flex items-center gap-3 bg-white p-3">
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate font-medium text-slate-800">{product.name}</p>
                                        <p className="text-xs text-slate-500">
                                            {formatMoney(product.sale_price)} c/u · ganancia{' '}
                                            {formatMoney(unitProfit(product))}
                                        </p>
                                    </div>
                                    <Input
                                        type="number"
                                        min={1}
                                        value={item.quantity}
                                        onChange={(e) => updateQty(index, Number(e.target.value))}
                                        className="w-20 text-center"
                                        aria-label={`Cantidad de ${product.name}`}
                                    />
                                    <span className="w-24 text-right font-semibold text-slate-800">
                                        {formatMoney(product.sale_price * item.quantity)}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => setCartItems((prev) => prev.filter((_, i) => i !== index))}
                                        className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
                                        aria-label={`Quitar ${product.name}`}
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Field label="Cliente">
                    <div className="relative">
                        <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                        <Select value={clientId} onChange={(e) => setClientId(e.target.value)} className="pl-10">
                            <option value="">Venta libre sin cliente</option>
                            {(clients.data ?? []).map((c) => (
                                <option key={c.id} value={c.id}>
                                    {c.name}
                                </option>
                            ))}
                        </Select>
                    </div>
                </Field>
                <Field label="Descripción" hint="Talla, color, sabor... (opcional)">
                    <Input value={description} onChange={(e) => setDescription(e.target.value)} maxLength={200} />
                </Field>
            </div>

            <SaleShippingFields
                type={shippingType}
                onTypeChange={setShippingType}
                value={shipping}
                onChange={setShipping}
            />

            <div className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-slate-100 bg-slate-50 p-4 sm:flex-row">
                <div className="flex w-full gap-8 sm:w-auto">
                    <div>
                        <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-400">
                            Utilidad
                        </span>
                        <span className="text-lg font-bold text-emerald-600">{formatMoney(totals.profit)}</span>
                    </div>
                    <div>
                        <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-400">
                            Total
                        </span>
                        <span className="text-2xl font-black text-slate-800">{formatMoney(totals.total)}</span>
                    </div>
                </div>
                <div className="flex w-full gap-3 sm:w-auto">
                    <Button type="button" variant="secondary" onClick={onCancel} fullWidth>
                        Cancelar
                    </Button>
                    <Button type="submit" loading={submitting} disabled={cartItems.length === 0} fullWidth>
                        {mode === 'edit' ? 'Guardar cambios' : 'Confirmar venta'}
                    </Button>
                </div>
            </div>
        </form>
    );
}
