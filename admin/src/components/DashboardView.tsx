import { useState } from 'react';
import {
    ResponsiveContainer, ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid,
    Tooltip, Legend, BarChart, PieChart, Pie, Cell,
} from 'recharts';
import { DollarSign, TrendingUp, Package, CreditCard, AlertTriangle, Award } from 'lucide-react';
import { api } from '../lib/apiClient';
import { useApi } from '../hooks/useApi';
import { formatMoney, formatNumber } from '../lib/money';
import { formatBucket, formatDate } from '../lib/dates';
import { Card, PageHeader, Spinner, ErrorState, StatTile, Badge, EmptyState } from './ui';

const RANGES = [
    { value: '7d', label: '7 días' },
    { value: '30d', label: '30 días' },
    { value: '90d', label: '90 días' },
    { value: 'all', label: 'Todo' },
];

const PIE_COLORS = ['#0240C7', '#3b66f6', '#608cfa', '#93b4fd', '#bfd3fe', '#0335a6', '#072e86'];

const STATUS_TONE = { GREEN: 'green', YELLOW: 'yellow', RED: 'red' } as const;
const STATUS_LABEL = { GREEN: 'Recomendada', YELLOW: 'Precaución', RED: 'Evitar' } as const;

const tooltipStyle = {
    contentStyle: { borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 13 },
};

export default function DashboardView() {
    const [range, setRange] = useState('30d');
    const { data, loading, error, refetch } = useApi(() => api.dashboard.stats(range), [range]);

    if (loading) return <Spinner label="Cargando panel..." />;
    if (error) return <ErrorState message={error} onRetry={refetch} />;
    if (!data) return null;

    const { totals, timeline, topProducts, byCategory, lowStock, cards, bestCard } = data;

    const timelineData = timeline.map((t) => ({ ...t, label: formatBucket(t.bucket) }));

    return (
        <div className="space-y-6">
            <PageHeader
                title="Panel de Control"
                subtitle="Resumen del negocio y obligaciones"
                actions={
                    <div className="flex rounded-xl bg-white p-1 ring-1 ring-slate-200">
                        {RANGES.map((r) => (
                            <button
                                key={r.value}
                                onClick={() => setRange(r.value)}
                                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                                    range === r.value
                                        ? 'bg-primary-600 text-white'
                                        : 'text-slate-500 hover:text-slate-800'
                                }`}
                            >
                                {r.label}
                            </button>
                        ))}
                    </div>
                }
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatTile
                    label="Ingresos"
                    value={formatMoney(totals.revenue)}
                    hint={`${totals.sales_count} ventas en el periodo`}
                    icon={<DollarSign size={20} />}
                />
                <StatTile
                    label="Ganancia"
                    value={formatMoney(totals.profit)}
                    hint={totals.revenue > 0 ? `${((totals.profit / totals.revenue) * 100).toFixed(1)}% de margen` : undefined}
                    icon={<TrendingUp size={20} />}
                    tone="green"
                />
                <StatTile
                    label="Inventario"
                    value={formatNumber(totals.inventory_units)}
                    hint={`${totals.product_count} productos · ${formatMoney(totals.inventory_cost_value)}`}
                    icon={<Package size={20} />}
                    tone="slate"
                />
                <StatTile
                    label="Deuda de tarjetas"
                    value={formatMoney(totals.total_debt)}
                    hint="Ciclo de facturación actual"
                    icon={<CreditCard size={20} />}
                    tone={totals.total_debt > 0 ? 'yellow' : 'slate'}
                />
            </div>

            <Card>
                <h3 className="mb-1 font-bold text-slate-800">Ingresos y ganancia</h3>
                <p className="mb-5 text-sm text-slate-500">Evolución en el periodo seleccionado</p>
                {timelineData.length === 0 ? (
                    <EmptyState title="Sin ventas en este periodo" />
                ) : (
                    <ResponsiveContainer width="100%" height={300}>
                        <ComposedChart data={timelineData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                            <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#94a3b8' }} tickLine={false} axisLine={false} />
                            <YAxis tick={{ fontSize: 12, fill: '#94a3b8' }} tickLine={false} axisLine={false} />
                            <Tooltip
                                {...tooltipStyle}
                                formatter={(value: number, name) => [formatMoney(value), name]}
                            />
                            <Legend wrapperStyle={{ fontSize: 13 }} />
                            <Bar dataKey="revenue" name="Ingresos" fill="#0240C7" radius={[6, 6, 0, 0]} maxBarSize={48} />
                            <Line
                                type="monotone"
                                dataKey="profit"
                                name="Ganancia"
                                stroke="#10b981"
                                strokeWidth={2.5}
                                dot={false}
                            />
                        </ComposedChart>
                    </ResponsiveContainer>
                )}
            </Card>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <Card>
                    <h3 className="mb-1 font-bold text-slate-800">Productos más vendidos</h3>
                    <p className="mb-5 text-sm text-slate-500">Por unidades en el periodo</p>
                    {topProducts.length === 0 ? (
                        <EmptyState title="Sin datos" />
                    ) : (
                        <ResponsiveContainer width="100%" height={300}>
                            <BarChart data={topProducts} layout="vertical" margin={{ left: 10, right: 20 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
                                <XAxis type="number" tick={{ fontSize: 12, fill: '#94a3b8' }} tickLine={false} axisLine={false} />
                                <YAxis
                                    type="category"
                                    dataKey="name"
                                    width={130}
                                    tick={{ fontSize: 11, fill: '#64748b' }}
                                    tickLine={false}
                                    axisLine={false}
                                    tickFormatter={(v: string) => (v.length > 20 ? `${v.slice(0, 19)}…` : v)}
                                />
                                <Tooltip {...tooltipStyle} formatter={(v: number) => [`${v} unidades`, 'Vendidas']} />
                                <Bar dataKey="units" fill="#0240C7" radius={[0, 6, 6, 0]} maxBarSize={22} />
                            </BarChart>
                        </ResponsiveContainer>
                    )}
                </Card>

                <Card>
                    <h3 className="mb-1 font-bold text-slate-800">Ingresos por categoría</h3>
                    <p className="mb-5 text-sm text-slate-500">Distribución del periodo</p>
                    {byCategory.length === 0 ? (
                        <EmptyState title="Sin datos" />
                    ) : (
                        <ResponsiveContainer width="100%" height={300}>
                            <PieChart>
                                <Pie
                                    data={byCategory}
                                    dataKey="revenue"
                                    nameKey="category"
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={62}
                                    outerRadius={100}
                                    paddingAngle={2}
                                >
                                    {byCategory.map((_, i) => (
                                        <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip {...tooltipStyle} formatter={(v: number) => formatMoney(v)} />
                                <Legend wrapperStyle={{ fontSize: 12 }} />
                            </PieChart>
                        </ResponsiveContainer>
                    )}
                </Card>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                <Card className="lg:col-span-2">
                    <h3 className="mb-1 font-bold text-slate-800">Próximos pagos de tarjetas</h3>
                    <p className="mb-5 text-sm text-slate-500">Ordenados por fecha de pago</p>
                    {cards.length === 0 ? (
                        <EmptyState title="No hay tarjetas registradas" />
                    ) : (
                        <div className="space-y-3">
                            {cards.map((card) => (
                                <div
                                    key={card.id}
                                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 px-4 py-3"
                                >
                                    <div className="min-w-0">
                                        <div className="flex items-center gap-2">
                                            <p className="truncate font-semibold text-slate-800">{card.name}</p>
                                            <Badge tone={STATUS_TONE[card.recommendation_status]}>
                                                {STATUS_LABEL[card.recommendation_status]}
                                            </Badge>
                                        </div>
                                        <p className="mt-0.5 text-xs text-slate-500">
                                            {card.bank} ····{card.last_digits} · paga el {formatDate(card.next_payment_date)}
                                        </p>
                                    </div>
                                    <div className="text-right">
                                        <p className="font-bold text-slate-800">{formatMoney(card.debt_amount ?? 0)}</p>
                                        <p className="text-xs text-slate-400">
                                            cupo {formatMoney(card.available_limit)}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </Card>

                <div className="space-y-4">
                    {bestCard && (
                        <Card className="bg-primary-600 text-white ring-0">
                            <div className="mb-2 flex items-center gap-2">
                                <Award size={18} />
                                <p className="text-xs font-semibold uppercase tracking-wide text-primary-100">
                                    Mejor tarjeta para comprar hoy
                                </p>
                            </div>
                            <p className="text-xl font-bold">{bestCard.name}</p>
                            <p className="mt-1 text-sm text-primary-100">
                                {bestCard.financing_days} días de financiamiento · pagas el{' '}
                                {formatDate(bestCard.payment_if_bought_today)}
                            </p>
                        </Card>
                    )}

                    <Card>
                        <div className="mb-4 flex items-center gap-2">
                            <AlertTriangle size={18} className="text-amber-500" />
                            <h3 className="font-bold text-slate-800">Stock bajo</h3>
                        </div>
                        {lowStock.length === 0 ? (
                            <p className="py-4 text-center text-sm text-slate-400">
                                Todos los productos tienen stock suficiente
                            </p>
                        ) : (
                            <ul className="space-y-2">
                                {lowStock.map((p) => (
                                    <li key={p.id} className="flex items-center justify-between gap-2 text-sm">
                                        <span className="truncate text-slate-600">{p.name}</span>
                                        <Badge tone={p.stock === 0 ? 'red' : 'yellow'}>{p.stock} u.</Badge>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </Card>
                </div>
            </div>
        </div>
    );
}
