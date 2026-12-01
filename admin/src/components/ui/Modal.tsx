import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';

type Size = 'sm' | 'md' | 'lg' | 'xl';

const SIZES: Record<Size, string> = {
    sm: 'max-w-md',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl',
};

interface ModalProps {
    open: boolean;
    onClose: () => void;
    title?: string;
    subtitle?: string;
    size?: Size;
    children: ReactNode;
    footer?: ReactNode;
}

// Rendered through a portal to document.body, so a single z-index works everywhere —
// nested modals no longer need to escalate past their parent's stacking context.
export default function Modal({ open, onClose, title, subtitle, size = 'md', children, footer }: ModalProps) {
    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        document.addEventListener('keydown', onKey);
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            document.removeEventListener('keydown', onKey);
            document.body.style.overflow = prev;
        };
    }, [open, onClose]);

    return createPortal(
        <AnimatePresence>
            {open && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.15 }}
                    onClick={onClose}
                    className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4"
                    role="dialog"
                    aria-modal="true"
                >
                    <motion.div
                        initial={{ opacity: 0, y: 16, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 16, scale: 0.98 }}
                        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                        onClick={(e) => e.stopPropagation()}
                        className={`w-full ${SIZES[size]} max-h-[90vh] flex flex-col rounded-2xl bg-white shadow-2xl overflow-hidden`}
                    >
                        {(title || subtitle) && (
                            <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-4">
                                <div className="min-w-0">
                                    {title && <h3 className="text-lg font-bold text-slate-800 truncate">{title}</h3>}
                                    {subtitle && <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>}
                                </div>
                                <button
                                    onClick={onClose}
                                    aria-label="Cerrar"
                                    className="shrink-0 rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                                >
                                    <X size={20} />
                                </button>
                            </div>
                        )}

                        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>

                        {footer && <div className="border-t border-slate-100 px-6 py-4 bg-slate-50">{footer}</div>}
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>,
        document.body
    );
}
