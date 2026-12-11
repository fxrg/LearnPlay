import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useAppStore } from '@/stores/useAppStore';

export function ToastHost() {
  const toasts = useAppStore((s) => s.toasts);
  const dismissToast = useAppStore((s) => s.dismissToast);

  return (
    <div
      className="fixed top-[calc(env(safe-area-inset-top)+4.5rem)] inset-x-4 z-50 flex flex-col items-center gap-2 pointer-events-none"
      aria-live="polite"
    >
      <AnimatePresence>
        {toasts.map((toast) => {
          const Icon =
            toast.tone === 'success'
              ? CheckCircle2
              : toast.tone === 'danger'
                ? AlertCircle
                : Info;

          const toneClass =
            toast.tone === 'success'
              ? 'bg-success text-white border-success-dark'
              : toast.tone === 'danger'
                ? 'bg-danger text-white border-danger-dark'
                : 'bg-ink text-white border-primary';

          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.2 }}
              className={`pointer-events-auto flex items-center gap-2.5 max-w-md w-full px-4 py-3 rounded-xl border-2 shadow-lg text-sm font-bold ${toneClass}`}
            >
              <Icon className="w-5 h-5 shrink-0" strokeWidth={2.5} />
              <span className="flex-1">{toast.message}</span>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Dismiss"
                className="p-1 rounded-lg hover:bg-white/15"
              >
                <X className="w-4 h-4" strokeWidth={2.5} />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
