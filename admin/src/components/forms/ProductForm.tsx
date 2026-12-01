import { useState, type FormEvent } from 'react';
import { api } from '../../lib/apiClient';
import { unitProfit, formatMoney } from '../../lib/money';
import { useToast } from '../../context/ToastContext';
import { Button, Field, Input } from '../ui';
import type { Product } from '../../types';

interface Props {
    product?: Product;
    onSuccess: () => void;
    onCancel: () => void;
}

export default function ProductForm({ product, onSuccess, onCancel }: Props) {
    const { notifyError } = useToast();
    const isEdit = !!product;

    const [form, setForm] = useState({
        name: product?.name ?? '',
        brand: product?.brand ?? '',
        category: product?.category ?? '',
        stock: product?.stock ?? 0,
        purchase_price: product?.purchase_price ?? 0,
        sale_price: product?.sale_price ?? 0,
        vfi: product?.vfi ?? 0,
    });
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);

    const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));
    const margin = unitProfit(form);

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        if (!form.name.trim()) return setError('El nombre es obligatorio');
        if (form.sale_price <= 0) return setError('El precio de venta debe ser mayor a 0');
        if (margin < 0) return setError('El precio de venta no cubre el costo más el VFI');

        setSaving(true);
        setError('');
        try {
            if (isEdit) await api.products.update(product.id, form);
            else await api.products.create(form);
            onSuccess();
        } catch (err) {
            notifyError(err);
            setError(err instanceof Error ? err.message : 'No se pudo guardar el producto');
        } finally {
            setSaving(false);
        }
    };

    return (
        <form onSubmit={submit} className="space-y-4">
            <Field label="Nombre" required>
                <Input value={form.name} onChange={(e) => set({ name: e.target.value })} required maxLength={120} />
            </Field>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Marca">
                    <Input value={form.brand ?? ''} onChange={(e) => set({ brand: e.target.value })} maxLength={80} />
                </Field>
                <Field label="Categoría">
                    <Input
                        value={form.category ?? ''}
                        onChange={(e) => set({ category: e.target.value })}
                        maxLength={80}
                        list="categorias"
                    />
                </Field>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Field label="Costo" required>
                    <Input
                        type="number"
                        step="0.01"
                        min={0}
                        value={form.purchase_price}
                        onChange={(e) => set({ purchase_price: Number(e.target.value) })}
                        required
                    />
                </Field>
                <Field label="Precio venta" required>
                    <Input
                        type="number"
                        step="0.01"
                        min={0}
                        value={form.sale_price}
                        onChange={(e) => set({ sale_price: Number(e.target.value) })}
                        required
                    />
                </Field>
                <Field label="VFI" hint="Costo variable por unidad">
                    <Input
                        type="number"
                        step="0.01"
                        min={0}
                        value={form.vfi ?? 0}
                        onChange={(e) => set({ vfi: Number(e.target.value) })}
                    />
                </Field>
            </div>

            {!isEdit && (
                <Field label="Stock inicial">
                    <Input
                        type="number"
                        min={0}
                        value={form.stock}
                        onChange={(e) => set({ stock: Number(e.target.value) })}
                    />
                </Field>
            )}

            <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
                <span className="text-sm font-medium text-slate-600">Ganancia por unidad</span>
                <span className={`text-lg font-bold ${margin >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                    {formatMoney(margin)}
                </span>
            </div>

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
                    {isEdit ? 'Guardar cambios' : 'Crear producto'}
                </Button>
            </div>
        </form>
    );
}
