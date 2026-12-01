import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';
import { Loader2, Inbox, AlertCircle } from 'lucide-react';

export { default as Modal } from './Modal';
export { default as Button } from './Button';
export { default as DataTable } from './DataTable';
export { default as ConfirmDialog, useConfirm } from './ConfirmDialog';

const FIELD_CLASS =
    'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 ' +
    'placeholder:text-slate-400 transition-colors focus:border-primary-500 focus:outline-none ' +
    'focus:ring-2 focus:ring-primary-500/20 disabled:bg-slate-50 disabled:text-slate-500';

interface FieldProps {
    label?: string;
    hint?: string;
    error?: string;
    required?: boolean;
    children: ReactNode;
}

export function Field({ label, hint, error, required, children }: FieldProps) {
    return (
        <label className="block">
            {label && (
                <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                    {label}
                    {required && <span className="ml-0.5 text-red-500">*</span>}
                </span>
            )}
            {children}
            {hint && !error && <span className="mt-1 block text-xs text-slate-400">{hint}</span>}
            {error && <span className="mt-1 block text-xs font-medium text-red-600">{error}</span>}
        </label>
    );
}

export function Input({ className = '', ...props }: InputHTMLAttributes<HTMLInputElement>) {
    return <input className={`${FIELD_CLASS} ${className}`} {...props} />;
}

export function Select({ className = '', children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
    return (
        <select className={`${FIELD_CLASS} ${className}`} {...props}>
            {children}
        </select>
    );
}

export function Textarea({ className = '', ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
    return <textarea className={`${FIELD_CLASS} resize-y ${className}`} {...props} />;
}

export function Card({ className = '', children }: { className?: string; children: ReactNode }) {
    return (
        <div className={`rounded-2xl border border-slate-100 bg-white p-5 shadow-sm ${className}`}>{children}</div>
    );
}

type Tone = 'green' | 'yellow' | 'red' | 'blue' | 'slate';

const TONES: Record<Tone, string> = {
    green: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    yellow: 'bg-amber-50 text-amber-800 ring-amber-200',
    red: 'bg-red-50 text-red-700 ring-red-200',
    blue: 'bg-primary-50 text-primary-700 ring-primary-200',
    slate: 'bg-slate-100 text-slate-600 ring-slate-200',
};

export function Badge({ tone = 'slate', children }: { tone?: Tone; children: ReactNode }) {
    return (
        <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${TONES[tone]}`}
        >
            {children}
        </span>
    );
}

export function PageHeader({
    title,
    subtitle,
    actions,
}: {
    title: string;
    subtitle?: string;
    actions?: ReactNode;
}) {
    return (
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between md:mb-8">
            <div>
                <h2 className="text-2xl font-bold tracking-tight text-slate-800 md:text-3xl">{title}</h2>
                {subtitle && <p className="mt-1 text-slate-500">{subtitle}</p>}
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
    );
}

export function Spinner({ label = 'Cargando...' }: { label?: string }) {
    return (
        <div className="flex flex-col items-center justify-center gap-3 py-16 text-slate-400">
            <Loader2 size={28} className="animate-spin" />
            <p className="text-sm font-medium">{label}</p>
        </div>
    );
}

export function EmptyState({
    title,
    description,
    action,
}: {
    title: string;
    description?: string;
    action?: ReactNode;
}) {
    return (
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-slate-200 py-16 text-center">
            <Inbox size={32} className="text-slate-300" />
            <div>
                <p className="font-semibold text-slate-700">{title}</p>
                {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
            </div>
            {action}
        </div>
    );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
    return (
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-red-100 bg-red-50/50 py-14 text-center">
            <AlertCircle size={30} className="text-red-400" />
            <div>
                <p className="font-semibold text-red-800">No se pudieron cargar los datos</p>
                <p className="mt-1 text-sm text-red-600">{message}</p>
            </div>
            {onRetry && (
                <button
                    onClick={onRetry}
                    className="rounded-lg bg-white px-4 py-2 text-sm font-medium text-red-700 ring-1 ring-red-200 transition-colors hover:bg-red-50"
                >
                    Reintentar
                </button>
            )}
        </div>
    );
}

export function StatTile({
    label,
    value,
    icon,
    tone = 'blue',
    hint,
}: {
    label: string;
    value: string;
    icon?: ReactNode;
    tone?: Tone;
    hint?: string;
}) {
    return (
        <Card className="flex items-start justify-between gap-3">
            <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</p>
                <p className="mt-1.5 truncate text-2xl font-bold text-slate-800">{value}</p>
                {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
            </div>
            {icon && (
                <div className={`shrink-0 rounded-xl p-2.5 ring-1 ${TONES[tone]}`} aria-hidden>
                    {icon}
                </div>
            )}
        </Card>
    );
}
