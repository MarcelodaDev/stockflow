import { useState } from 'react';
import { FileDown, FileSpreadsheet, RefreshCw, ShoppingBag, Package, TrendingUp } from 'lucide-react';
import { api } from '../lib/apiClient';
import { exportToPdf, exportToExcel } from '../lib/export';
import { isoDaysAgo, todayIso } from '../lib/dates';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Button, PageHeader, Card, Field, Input, Select, Spinner, EmptyState } from './ui';

type ReportKey = 'sales' | 'inventory' | 'profit';

const REPORTS: Record<ReportKey, { label: string; description: string; icon: typeof Package; dated: boolean }> = {
    sales: {
        label: 'Ventas',
        description: 'Detalle de cada venta con cliente, total y ganancia.',
        icon: ShoppingBag,
        dated: true,
    },
    inventory: {
        label: 'Inventario',
        description: 'Stock actual, valorización y ganancia esperada por producto.',
        icon: Package,
        dated: false,
    },
    profit: {
        label: 'Ganancias',
        description: 'Ingresos y ganancia agrupados por día o por mes.',
        icon: TrendingUp,
        dated: true,
    },
};

export default function ReportsView() {
    const { can } = useAuth();
    const { notify, notifyError } = useToast();

    const [type, setType] = useState<ReportKey>('sales');
    const [from, setFrom] = useState(isoDaysAgo(30));
    const [to, setTo] = useState(todayIso());
    const [groupBy, setGroupBy] = useState<'day' | 'month'>('day');
    const [rows, setRows] = useState<Record<string, unknown>[] | null>(null);
    const [loading, setLoading] = useState(false);
    const [exporting, setExporting] = useState<'pdf' | 'excel' | null>(null);

    const config = REPORTS[type];
    const canExport = can('admin');

    const generate = async () => {
        setLoading(true);
        try {
            const data =
                type === 'sales'
                    ? await api.reports.sales({ from, to })
                    : type === 'inventory'
                      ? await api.reports.inventory()
                      : await api.reports.profit({ from, to, groupBy });
            setRows(data);
            if (data.length === 0) notify('El reporte no devolvió resultados', 'warning');
        } catch (err) {
            notifyError(err);
            setRows(null);
        } finally {
            setLoading(false);
        }
    };

    const runExport = async (format: 'pdf' | 'excel') => {
        if (!rows?.length) return;
        setExporting(format);
        try {
            const title = `Reporte de ${config.label}`;
            const filename = `reporte-${type}-${todayIso()}`;
            if (format === 'pdf') await exportToPdf(rows, title, filename);
            else await exportToExcel(rows, config.label, filename);
            notify(`Reporte exportado a ${format === 'pdf' ? 'PDF' : 'Excel'}`);
        } catch (err) {
            notifyError(err);
        } finally {
            setExporting(null);
        }
    };

    const headers = rows?.length ? Object.keys(rows[0]) : [];

    return (
        <div>
            <PageHeader title="Reportes" subtitle="Genera y exporta información del negocio" />

            <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
                {(Object.keys(REPORTS) as ReportKey[]).map((key) => {
                    const { label, description, icon: Icon } = REPORTS[key];
                    const active = type === key;
                    return (
                        <button
                            key={key}
                            onClick={() => {
                                setType(key);
                                setRows(null);
                            }}
                            className={`rounded-2xl border p-4 text-left transition-colors ${
                                active
                                    ? 'border-primary-500 bg-primary-50/60 ring-1 ring-primary-500'
                                    : 'border-slate-100 bg-white hover:border-slate-200'
                            }`}
                        >
                            <Icon size={20} className={active ? 'text-primary-600' : 'text-slate-400'} />
                            <p className="mt-2 font-semibold text-slate-800">{label}</p>
                            <p className="mt-0.5 text-xs text-slate-500">{description}</p>
                        </button>
                    );
                })}
            </div>

            <Card className="mb-6">
                <div className="flex flex-wrap items-end gap-4">
                    {config.dated && (
                        <>
                            <Field label="Desde">
                                <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
                            </Field>
                            <Field label="Hasta">
                                <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
                            </Field>
                        </>
                    )}
                    {type === 'profit' && (
                        <Field label="Agrupar por">
                            <Select value={groupBy} onChange={(e) => setGroupBy(e.target.value as 'day' | 'month')}>
                                <option value="day">Día</option>
                                <option value="month">Mes</option>
                            </Select>
                        </Field>
                    )}
                    <Button onClick={generate} loading={loading} icon={<RefreshCw size={16} />}>
                        Generar reporte
                    </Button>

                    {rows && rows.length > 0 && canExport && (
                        <div className="ml-auto flex gap-2">
                            <Button
                                variant="secondary"
                                onClick={() => runExport('pdf')}
                                loading={exporting === 'pdf'}
                                icon={<FileDown size={16} />}
                            >
                                PDF
                            </Button>
                            <Button
                                variant="secondary"
                                onClick={() => runExport('excel')}
                                loading={exporting === 'excel'}
                                icon={<FileSpreadsheet size={16} />}
                            >
                                Excel
                            </Button>
                        </div>
                    )}
                </div>
                {rows && rows.length > 0 && !canExport && (
                    <p className="mt-4 text-xs text-slate-400">
                        La exportación de archivos está disponible solo para administradores.
                    </p>
                )}
            </Card>

            {loading ? (
                <Spinner label="Generando reporte..." />
            ) : !rows ? (
                <EmptyState
                    title="Ningún reporte generado"
                    description="Elige un tipo de reporte y pulsa «Generar reporte»."
                />
            ) : rows.length === 0 ? (
                <EmptyState title="Sin resultados" description="No hay datos en el rango seleccionado." />
            ) : (
                <>
                    <p className="mb-3 text-sm text-slate-500">{rows.length} filas</p>
                    <div className="overflow-x-auto rounded-2xl border border-slate-100 bg-white shadow-sm">
                        <table className="w-full min-w-[640px] text-sm">
                            <thead>
                                <tr className="border-b border-slate-100 bg-slate-50/70">
                                    {headers.map((h) => (
                                        <th
                                            key={h}
                                            className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500"
                                        >
                                            {h.replace(/_/g, ' ')}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50">
                                {rows.slice(0, 100).map((row, i) => (
                                    <tr key={i} className="transition-colors hover:bg-slate-50/70">
                                        {headers.map((h) => (
                                            <td key={h} className="px-4 py-2.5 text-slate-700">
                                                {String(row[h] ?? '—')}
                                            </td>
                                        ))}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    {rows.length > 100 && (
                        <p className="mt-3 text-xs text-slate-400">
                            Mostrando las primeras 100 filas. La exportación incluye las {rows.length}.
                        </p>
                    )}
                </>
            )}
        </div>
    );
}
