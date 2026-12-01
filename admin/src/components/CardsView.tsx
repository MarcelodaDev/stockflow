import { useState, type FormEvent } from 'react';
import { Plus, Pencil, Trash2, Receipt, CheckCircle2 } from 'lucide-react';
import { api } from '../lib/apiClient';
import { useApi } from '../hooks/useApi';
import { formatMoney } from '../lib/money';
import { formatDate } from '../lib/dates';
import { useToast } from '../context/ToastContext';
import {
    Button, PageHeader, Modal, Card as UICard, Badge, Field, Input, Select,
    Spinner, ErrorState, EmptyState, useConfirm,
} from './ui';
import type { Card, Expense } from '../types';

const STATUS_TONE = { GREEN: 'green', YELLOW: 'yellow', RED: 'red' } as const;
const STATUS_LABEL = { GREEN: 'Recomendada', YELLOW: 'Precaución', RED: 'Evitar' } as const;

function CardForm({ card, onSuccess, onCancel }: { card?: Card; onSuccess: () => void; onCancel: () => void }) {
    const { notifyError } = useToast();
    const [form, setForm] = useState({
        name: card?.name ?? '',
        bank: card?.bank ?? '',
        last_digits: card?.last_digits ?? '',
        cut_day: card?.cut_day ?? 1,
        payment_day: card?.payment_day ?? 1,
        payment_type: card?.payment_type ?? 'fixed',
        available_limit: card?.available_limit ?? 0,
    });
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);

    const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        if (!form.name.trim() || !form.bank.trim()) return setError('Nombre y banco son obligatorios');
        if (form.cut_day < 1 || form.cut_day > 31) return setError('El día de corte debe estar entre 1 y 31');

        setSaving(true);
        setError('');
        try {
            if (card) await api.cards.update(card.id, form);
            else await api.cards.create(form);
            onSuccess();
        } catch (err) {
            notifyError(err);
            setError(err instanceof Error ? err.message : 'No se pudo guardar la tarjeta');
        } finally {
            setSaving(false);
        }
    };

    return (
        <form onSubmit={submit} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Nombre" required>
                    <Input value={form.name} onChange={(e) => set({ name: e.target.value })} required maxLength={80} />
                </Field>
                <Field label="Banco" required>
                    <Input value={form.bank} onChange={(e) => set({ bank: e.target.value })} required maxLength={80} />
                </Field>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Últimos 4 dígitos">
                    <Input
                        value={form.last_digits ?? ''}
                        onChange={(e) => set({ last_digits: e.target.value.replace(/\D/g, '') })}
                        maxLength={4}
                        placeholder="1234"
                    />
                </Field>
                <Field label="Cupo disponible">
                    <Input
                        type="number"
                        step="0.01"
                        min={0}
                        value={form.available_limit}
                        onChange={(e) => set({ available_limit: Number(e.target.value) })}
                    />
                </Field>
            </div>

            <Field label="Tipo de pago">
                <Select value={form.payment_type} onChange={(e) => set({ payment_type: e.target.value })}>
                    <option value="fixed">Día fijo del mes</option>
                    <option value="days_after">Días después del corte</option>
                </Select>
            </Field>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Día de corte" required>
                    <Input
                        type="number"
                        min={1}
                        max={31}
                        value={form.cut_day}
                        onChange={(e) => set({ cut_day: Number(e.target.value) })}
                        required
                    />
                </Field>
                <Field
                    label={form.payment_type === 'days_after' ? 'Días tras el corte' : 'Día de pago'}
                    required
                >
                    <Input
                        type="number"
                        min={1}
                        max={form.payment_type === 'days_after' ? 90 : 31}
                        value={form.payment_day}
                        onChange={(e) => set({ payment_day: Number(e.target.value) })}
                        required
                    />
                </Field>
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
                    {card ? 'Guardar cambios' : 'Agregar tarjeta'}
                </Button>
            </div>
        </form>
    );
}

function CardExpenses({ cardId }: { cardId: number }) {
    const { data, loading } = useApi(() => api.expenses.list(cardId), [cardId]);
    if (loading) return <Spinner />;
    if (!data?.length) return <EmptyState title="Sin gastos registrados" />;

    return (
        <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-100">
            {data.map((e: Expense) => (
                <li key={e.id} className="flex items-center justify-between gap-3 p-3">
                    <div className="min-w-0">
                        <p className="truncate font-medium text-slate-800">{e.description || 'Gasto'}</p>
                        <p className="text-xs text-slate-500">
                            {formatDate(e.purchase_date)}
                            {e.estimated_payment_date && ` · paga ${formatDate(e.estimated_payment_date)}`}
                        </p>
                    </div>
                    <div className="flex items-center gap-3">
                        <span className="font-semibold text-slate-700">{formatMoney(e.amount)}</span>
                        <Badge tone={e.is_paid ? 'green' : 'yellow'}>{e.is_paid ? 'Pagado' : 'Pendiente'}</Badge>
                    </div>
                </li>
            ))}
        </ul>
    );
}

export default function CardsView() {
    const { notify, notifyError } = useToast();
    const confirm = useConfirm();

    const cards = useApi(() => api.cards.list(), []);
    const expenses = useApi(() => api.expenses.list(), []);

    const [creating, setCreating] = useState(false);
    const [editing, setEditing] = useState<Card | null>(null);
    const [viewing, setViewing] = useState<Card | null>(null);

    const refetchAll = () => {
        cards.refetch();
        expenses.refetch();
    };

    const debtFor = (card: Card) =>
        (expenses.data ?? [])
            .filter((e) => e.card_id === card.id && e.is_paid === 0)
            .filter((e) => {
                if (!e.estimated_payment_date) return true;
                return (
                    new Date(e.estimated_payment_date).getTime() <=
                    new Date(card.next_payment_date).getTime() + 86400000
                );
            })
            .reduce((sum, e) => sum + e.amount, 0);

    const remove = async (card: Card) => {
        const ok = await confirm({
            title: 'Eliminar tarjeta',
            message: `Se eliminará "${card.name}" y todos sus gastos asociados.`,
            confirmLabel: 'Eliminar',
            danger: true,
        });
        if (!ok) return;
        try {
            await api.cards.remove(card.id);
            notify('Tarjeta eliminada');
            refetchAll();
        } catch (err) {
            notifyError(err);
        }
    };

    const pay = async (card: Card) => {
        const ok = await confirm({
            title: 'Pagar tarjeta',
            message: `Se marcarán como pagados todos los gastos pendientes de "${card.name}" y se restaurará el cupo.`,
            confirmLabel: 'Confirmar pago',
        });
        if (!ok) return;
        try {
            const res = await api.cards.pay(card.id);
            notify(`Pago registrado. Cupo restaurado: ${formatMoney(res.restored_amount)}`);
            refetchAll();
        } catch (err) {
            notifyError(err);
        }
    };

    if (cards.loading) return <Spinner label="Cargando tarjetas..." />;
    if (cards.error) return <ErrorState message={cards.error} onRetry={cards.refetch} />;

    return (
        <div>
            <PageHeader
                title="Tarjetas de Crédito"
                subtitle="Ciclos de facturación y deuda por tarjeta"
                actions={
                    <Button onClick={() => setCreating(true)} icon={<Plus size={18} />}>
                        Nueva tarjeta
                    </Button>
                }
            />

            {(cards.data ?? []).length === 0 ? (
                <EmptyState
                    title="No hay tarjetas registradas"
                    description="Agrega una tarjeta para llevar el control de tus compras a crédito."
                    action={<Button onClick={() => setCreating(true)}>Agregar tarjeta</Button>}
                />
            ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {(cards.data ?? []).map((card) => {
                        const debt = debtFor(card);
                        const usage =
                            card.available_limit + debt > 0
                                ? Math.min(100, (debt / (card.available_limit + debt)) * 100)
                                : 0;

                        return (
                            <UICard key={card.id} className="flex flex-col">
                                <div className="mb-4 flex items-start justify-between gap-2">
                                    <div className="min-w-0">
                                        <p className="truncate font-bold text-slate-800">{card.name}</p>
                                        <p className="text-xs text-slate-500">
                                            {card.bank} ····{card.last_digits}
                                        </p>
                                    </div>
                                    <Badge tone={STATUS_TONE[card.recommendation_status]}>
                                        {STATUS_LABEL[card.recommendation_status]}
                                    </Badge>
                                </div>

                                <div className="mb-4 space-y-1.5 text-sm">
                                    <div className="flex justify-between">
                                        <span className="text-slate-500">Deuda del ciclo</span>
                                        <span className="font-semibold text-slate-800">{formatMoney(debt)}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-slate-500">Cupo disponible</span>
                                        <span className="font-medium text-slate-700">
                                            {formatMoney(card.available_limit)}
                                        </span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-slate-500">Próximo pago</span>
                                        <span className="font-medium text-slate-700">
                                            {formatDate(card.next_payment_date)}
                                        </span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-slate-500">Financiamiento hoy</span>
                                        <span className="font-medium text-primary-600">{card.financing_days} días</span>
                                    </div>
                                </div>

                                <div className="mb-4">
                                    <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                                        <div
                                            className={`h-full rounded-full transition-all ${
                                                usage > 75 ? 'bg-red-500' : usage > 40 ? 'bg-amber-500' : 'bg-emerald-500'
                                            }`}
                                            style={{ width: `${usage}%` }}
                                        />
                                    </div>
                                    <p className="mt-1 text-xs text-slate-400">{usage.toFixed(0)}% del cupo utilizado</p>
                                </div>

                                <div className="mt-auto flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                                    <Button size="sm" variant="ghost" onClick={() => setViewing(card)} icon={<Receipt size={14} />}>
                                        Gastos
                                    </Button>
                                    {debt > 0 && (
                                        <Button size="sm" variant="ghost" onClick={() => pay(card)} icon={<CheckCircle2 size={14} />}>
                                            Pagar
                                        </Button>
                                    )}
                                    <button
                                        onClick={() => setEditing(card)}
                                        className="ml-auto rounded-lg p-2 text-slate-400 transition-colors hover:bg-primary-50 hover:text-primary-600"
                                        aria-label="Editar"
                                    >
                                        <Pencil size={15} />
                                    </button>
                                    <button
                                        onClick={() => remove(card)}
                                        className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
                                        aria-label="Eliminar"
                                    >
                                        <Trash2 size={15} />
                                    </button>
                                </div>
                            </UICard>
                        );
                    })}
                </div>
            )}

            <Modal open={creating} onClose={() => setCreating(false)} title="Nueva tarjeta">
                <CardForm
                    onSuccess={() => {
                        setCreating(false);
                        notify('Tarjeta agregada');
                        refetchAll();
                    }}
                    onCancel={() => setCreating(false)}
                />
            </Modal>

            <Modal open={!!editing} onClose={() => setEditing(null)} title="Editar tarjeta">
                {editing && (
                    <CardForm
                        card={editing}
                        onSuccess={() => {
                            setEditing(null);
                            notify('Tarjeta actualizada');
                            refetchAll();
                        }}
                        onCancel={() => setEditing(null)}
                    />
                )}
            </Modal>

            <Modal
                open={!!viewing}
                onClose={() => setViewing(null)}
                title="Gastos de la tarjeta"
                subtitle={viewing?.name}
                size="lg"
            >
                {viewing && <CardExpenses cardId={viewing.id} />}
            </Modal>
        </div>
    );
}
