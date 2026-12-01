import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, AlertTriangle, XCircle, X } from 'lucide-react';
import { ApiError } from '../lib/apiClient';

type ToastKind = 'success' | 'error' | 'warning';

interface Toast {
    id: number;
    kind: ToastKind;
    message: string;
}

interface ToastValue {
    notify: (message: string, kind?: ToastKind) => void;
    notifyError: (err: unknown) => void;
}

const ToastContext = createContext<ToastValue | undefined>(undefined);

const STYLES: Record<ToastKind, { icon: typeof CheckCircle2; className: string }> = {
    success: { icon: CheckCircle2, className: 'bg-emerald-50 text-emerald-800 ring-emerald-200' },
    error: { icon: XCircle, className: 'bg-red-50 text-red-800 ring-red-200' },
    warning: { icon: AlertTriangle, className: 'bg-amber-50 text-amber-900 ring-amber-200' },
};

export function ToastProvider({ children }: { children: ReactNode }) {
    const [toasts, setToasts] = useState<Toast[]>([]);

    const dismiss = useCallback((id: number) => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
    }, []);

    const notify = useCallback(
        (message: string, kind: ToastKind = 'success') => {
            const id = Date.now() + Math.random();
            setToasts((prev) => [...prev, { id, kind, message }]);
            setTimeout(() => dismiss(id), 5000);
        },
        [dismiss]
    );

    // A 403 is a permission problem, not a session problem — it gets a warning toast
    // and the user stays logged in.
    const notifyError = useCallback(
        (err: unknown) => {
            if (err instanceof ApiError) {
                if (err.status === 401) return; // AuthProvider already handles the logout
                return notify(err.message, err.status === 403 ? 'warning' : 'error');
            }
            notify(err instanceof Error ? err.message : 'Ocurrió un error inesperado', 'error');
        },
        [notify]
    );

    return (
        <ToastContext.Provider value={{ notify, notifyError }}>
            {children}
            <div className="fixed bottom-6 right-6 z-[100] flex flex-col gap-3 pointer-events-none">
                <AnimatePresence>
                    {toasts.map((toast) => {
                        const { icon: Icon, className } = STYLES[toast.kind];
                        return (
                            <motion.div
                                key={toast.id}
                                initial={{ opacity: 0, y: 20, scale: 0.95 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, x: 40, scale: 0.95 }}
                                transition={{ duration: 0.2 }}
                                className={`pointer-events-auto flex items-start gap-3 rounded-xl px-4 py-3 shadow-lg ring-1 max-w-sm ${className}`}
                                role="status"
                            >
                                <Icon size={18} className="mt-0.5 shrink-0" />
                                <p className="text-sm font-medium flex-1">{toast.message}</p>
                                <button
                                    onClick={() => dismiss(toast.id)}
                                    className="shrink-0 opacity-60 hover:opacity-100 transition-opacity"
                                    aria-label="Cerrar notificación"
                                >
                                    <X size={16} />
                                </button>
                            </motion.div>
                        );
                    })}
                </AnimatePresence>
            </div>
        </ToastContext.Provider>
    );
}

export function useToast() {
    const ctx = useContext(ToastContext);
    if (!ctx) throw new Error('useToast debe usarse dentro de ToastProvider');
    return ctx;
}
