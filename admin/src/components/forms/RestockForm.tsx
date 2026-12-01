import { useState, type FormEvent } from 'react';
import { api } from '../../lib/apiClient';
import { useApi } from '../../hooks/useApi';
import { formatMoney, unitProfit } from '../../lib/money';
import { formatDate, todayIso } from '../../lib/dates';
import { useToast } from '../../context/ToastContext';
import { Button, Field, Input, Select, Spinner } from '../ui';
import type { Product } from '../../types';

interface Props {
    product: Product;
    onSuccess: () => void;
    onCancel: () => void;
}

export default function RestockForm({ product, onSuccess, onCancel }: Props) {
    const { notifyError } = useToast();
    const cards = useApi(() => api.cards.list(), []);

    const [cardId, setCardId] = useState<string>('cash');
    const [quantity, setQuantity] = useState(1);
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);

    const totalCost = product.purchase_price * quantity;
    const estimatedProfit = unitProfit(product) * quantity;
    const selectedCard = cards.data?.find((c) => String(c.id) === cardId);

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        if (quantity <= 0) return setError('La cantidad debe ser mayor a 0');
        if (selectedCard && totalCost > selectedCard.available_limit) {
            return setError(
                `El cupo disponible (${formatMoney(selectedCard.available_limit)}) no cubre ${formatMoney(totalCost)}`
            );
        }

        setSaving(true);
        setError('');
        try {
            await api.products.buy(product.id, {
                card_id: cardId === 'cash' ? 'cash' : Number(cardId),
                quantity,
                estimated_payment_date: selectedCard?.payment_if_bought_today ?? todayIso(),
            });
            onSuccess();
        } catch (err) {
            notifyError(err);
            setError(err instanceof Error ? err.message : 'No se pudo registrar la compra');
        } finally {
            setSaving(false);
        }
    };

    if (cards.loading) return <Spinner />;

    return (
        <form onSubmit={submit} className="space-y-4">
            <div className="rounded-xl bg-slate-50 p-4">
                <p className="font-semibold text-slate-800">{product.name}</p>
                <p className="text-sm text-slate-500">
                    Stock actual: {product.stock} · costo unitario {formatMoney(product.purchase_price)}
                </p>
            </div>

            <Field label="Cantidad a comprar" required>
                <Input
                    type="number"
                    min={1}
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                    required
                />
            </Field>

            <Field label="Forma de pago" required>
                <Select value={cardId} onChange={(e) => setCardId(e.target.value)}>
                    <option value="cash">Efectivo (pagado)</option>
                    {(cards.data ?? []).map((c) => (
                        <option key={c.id} value={c.id}>
                            {c.name} — {c.bank} ····{c.last_digits} · cupo {formatMoney(c.available_limit)}
                        </option>
                    ))}
                </Select>
            </Field>

            {selectedCard && (
                <div className="rounded-xl border border-primary-100 bg-primary-50/50 p-4 text-sm">
                    <p className="text-slate-700">
                        <span className="font-semibold">{selectedCard.financing_days} días</span> de financiamiento
                    </p>
                    <p className="mt-0.5 text-slate-500">
                        Pagarías el {formatDate(selectedCard.payment_if_bought_today)}
                    </p>
                </div>
            )}

            <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
                <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Costo total</p>
                    <p className="text-xl font-bold text-slate-800">{formatMoney(totalCost)}</p>
                </div>
                <div className="text-right">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Ganancia esperada</p>
                    <p className="text-lg font-bold text-emerald-600">{formatMoney(estimatedProfit)}</p>
                </div>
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
                    Registrar compra
                </Button>
            </div>
        </form>
    );
}
