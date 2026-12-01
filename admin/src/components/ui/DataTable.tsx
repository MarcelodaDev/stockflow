import { useMemo, useState, type ReactNode } from 'react';
import { ArrowUpDown, ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { Spinner, EmptyState, ErrorState, Input } from './index';

export interface Column<T> {
    key: string;
    header: string;
    sortable?: boolean;
    align?: 'left' | 'right' | 'center';
    className?: string;
    render?: (row: T) => ReactNode;
    value?: (row: T) => string | number;
}

interface ServerPagination {
    page: number;
    total: number;
    limit: number;
    onPageChange: (page: number) => void;
}

interface DataTableProps<T> {
    columns: Column<T>[];
    data: T[];
    rowKey: (row: T) => string | number;
    searchKeys?: (keyof T | ((row: T) => string))[];
    searchPlaceholder?: string;
    pageSize?: number;
    loading?: boolean;
    error?: string | null;
    onRetry?: () => void;
    emptyTitle?: string;
    emptyDescription?: string;
    emptyAction?: ReactNode;
    onRowClick?: (row: T) => void;
    toolbar?: ReactNode;
    // When provided, filtering and paging are the server's job and local slicing is off.
    pagination?: ServerPagination;
}

const ALIGN = { left: 'text-left', right: 'text-right', center: 'text-center' };

export default function DataTable<T>({
    columns,
    data,
    rowKey,
    searchKeys,
    searchPlaceholder = 'Buscar...',
    pageSize = 15,
    loading,
    error,
    onRetry,
    emptyTitle = 'Sin registros',
    emptyDescription,
    emptyAction,
    onRowClick,
    toolbar,
    pagination,
}: DataTableProps<T>) {
    const [query, setQuery] = useState('');
    const [sort, setSort] = useState<{ key: string; dir: 'asc' | 'desc' } | null>(null);
    const [localPage, setLocalPage] = useState(1);

    const serverMode = !!pagination;

    const filtered = useMemo(() => {
        if (serverMode || !searchKeys || !query.trim()) return data;
        const q = query.toLowerCase();
        return data.filter((row) =>
            searchKeys.some((k) => {
                const raw = typeof k === 'function' ? k(row) : row[k];
                return String(raw ?? '').toLowerCase().includes(q);
            })
        );
    }, [data, query, searchKeys, serverMode]);

    const sorted = useMemo(() => {
        if (!sort) return filtered;
        const col = columns.find((c) => c.key === sort.key);
        if (!col) return filtered;
        const get = (row: T) =>
            col.value ? col.value(row) : ((row as Record<string, unknown>)[col.key] as string | number);

        return [...filtered].sort((a, b) => {
            const va = get(a);
            const vb = get(b);
            if (va == null) return 1;
            if (vb == null) return -1;
            const cmp = typeof va === 'number' && typeof vb === 'number' ? va - vb : String(va).localeCompare(String(vb), 'es');
            return sort.dir === 'asc' ? cmp : -cmp;
        });
    }, [filtered, sort, columns]);

    const totalPages = serverMode
        ? Math.max(1, Math.ceil(pagination.total / pagination.limit))
        : Math.max(1, Math.ceil(sorted.length / pageSize));
    const page = serverMode ? pagination.page : Math.min(localPage, totalPages);
    const pageRows = serverMode ? sorted : sorted.slice((page - 1) * pageSize, page * pageSize);
    const setPage = (p: number) => (serverMode ? pagination.onPageChange(p) : setLocalPage(p));

    const toggleSort = (key: string) => {
        setSort((prev) =>
            prev?.key === key ? { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' }
        );
        if (!serverMode) setLocalPage(1);
    };

    const showSearch = !!searchKeys?.length || serverMode;
    const totalCount = serverMode ? pagination.total : sorted.length;

    return (
        <div className="space-y-4">
            {(showSearch || toolbar) && (
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    {showSearch && (
                        <div className="relative max-w-sm flex-1">
                            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                            <Input
                                value={query}
                                onChange={(e) => {
                                    setQuery(e.target.value);
                                    setPage(1);
                                }}
                                placeholder={searchPlaceholder}
                                className="pl-9"
                                aria-label={searchPlaceholder}
                            />
                        </div>
                    )}
                    {toolbar}
                </div>
            )}

            {loading ? (
                <Spinner />
            ) : error ? (
                <ErrorState message={error} onRetry={onRetry} />
            ) : pageRows.length === 0 ? (
                <EmptyState
                    title={query ? 'Sin coincidencias' : emptyTitle}
                    description={query ? `No se encontraron resultados para "${query}"` : emptyDescription}
                    action={query ? undefined : emptyAction}
                />
            ) : (
                <>
                    <div className="overflow-x-auto rounded-2xl border border-slate-100 bg-white shadow-sm">
                        <table className="w-full min-w-[640px] text-sm">
                            <thead>
                                <tr className="border-b border-slate-100 bg-slate-50/70">
                                    {columns.map((col) => (
                                        <th
                                            key={col.key}
                                            className={`px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500 ${
                                                ALIGN[col.align ?? 'left']
                                            }`}
                                        >
                                            {col.sortable ? (
                                                <button
                                                    onClick={() => toggleSort(col.key)}
                                                    className={`inline-flex items-center gap-1.5 transition-colors hover:text-slate-800 ${
                                                        sort?.key === col.key ? 'text-primary-600' : ''
                                                    }`}
                                                >
                                                    {col.header}
                                                    <ArrowUpDown size={12} />
                                                </button>
                                            ) : (
                                                col.header
                                            )}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50">
                                {pageRows.map((row) => (
                                    <tr
                                        key={rowKey(row)}
                                        onClick={onRowClick ? () => onRowClick(row) : undefined}
                                        className={`transition-colors hover:bg-slate-50/70 ${
                                            onRowClick ? 'cursor-pointer' : ''
                                        }`}
                                    >
                                        {columns.map((col) => (
                                            <td
                                                key={col.key}
                                                className={`px-4 py-3 text-slate-700 ${ALIGN[col.align ?? 'left']} ${
                                                    col.className ?? ''
                                                }`}
                                            >
                                                {col.render
                                                    ? col.render(row)
                                                    : String((row as Record<string, unknown>)[col.key] ?? '—')}
                                            </td>
                                        ))}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {totalPages > 1 && (
                        <div className="flex items-center justify-between gap-4">
                            <p className="text-xs text-slate-500">
                                Página {page} de {totalPages} · {totalCount} registros
                            </p>
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={() => setPage(page - 1)}
                                    disabled={page <= 1}
                                    className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                                    aria-label="Página anterior"
                                >
                                    <ChevronLeft size={18} />
                                </button>
                                <button
                                    onClick={() => setPage(page + 1)}
                                    disabled={page >= totalPages}
                                    className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                                    aria-label="Página siguiente"
                                >
                                    <ChevronRight size={18} />
                                </button>
                            </div>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}
