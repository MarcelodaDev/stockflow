import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';
import Modal from './Modal';
import Button from './Button';

interface ConfirmOptions {
    title: string;
    message: string;
    confirmLabel?: string;
    cancelLabel?: string;
    danger?: boolean;
}

type ConfirmFn = (options: ConfirmOptions) => Promise<boolean>;

const ConfirmContext = createContext<ConfirmFn | undefined>(undefined);

// Replaces the seven window.confirm() calls, which look unfinished in a screenshot.
export default function ConfirmDialog({ children }: { children: ReactNode }) {
    const [options, setOptions] = useState<ConfirmOptions | null>(null);
    const resolver = useRef<((value: boolean) => void) | null>(null);

    const confirm = useCallback<ConfirmFn>((opts) => {
        setOptions(opts);
        return new Promise<boolean>((resolve) => {
            resolver.current = resolve;
        });
    }, []);

    const settle = (value: boolean) => {
        resolver.current?.(value);
        resolver.current = null;
        setOptions(null);
    };

    return (
        <ConfirmContext.Provider value={confirm}>
            {children}
            <Modal open={!!options} onClose={() => settle(false)} size="sm">
                {options && (
                    <div className="text-center">
                        <div
                            className={`mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full ${
                                options.danger ? 'bg-red-50 text-red-500' : 'bg-amber-50 text-amber-500'
                            }`}
                        >
                            <AlertTriangle size={24} />
                        </div>
                        <h3 className="text-lg font-bold text-slate-800">{options.title}</h3>
                        <p className="mt-2 text-sm text-slate-500">{options.message}</p>
                        <div className="mt-6 flex gap-3">
                            <Button variant="secondary" fullWidth onClick={() => settle(false)}>
                                {options.cancelLabel ?? 'Cancelar'}
                            </Button>
                            <Button
                                variant={options.danger ? 'danger' : 'primary'}
                                fullWidth
                                onClick={() => settle(true)}
                            >
                                {options.confirmLabel ?? 'Confirmar'}
                            </Button>
                        </div>
                    </div>
                )}
            </Modal>
        </ConfirmContext.Provider>
    );
}

export function useConfirm() {
    const ctx = useContext(ConfirmContext);
    if (!ctx) throw new Error('useConfirm debe usarse dentro de ConfirmDialog');
    return ctx;
}
