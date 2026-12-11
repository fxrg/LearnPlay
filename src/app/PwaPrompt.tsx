import { useRegisterSW } from 'virtual:pwa-register/react';
import { RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAppStore } from '@/stores/useAppStore';

/**
 * Prompts the user before applying a new service worker. Never reloads mid-lesson (AGENTS.md §10).
 */
export function PwaPrompt() {
  const { t } = useTranslation();
  const route = useAppStore((s) => s.route);

  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisterError(err: unknown) {
      console.warn('SW registration skipped:', err);
    },
  });

  if (!needRefresh || route === 'lesson') return null;

  return (
    <div className="fixed bottom-20 inset-x-4 z-40 flex justify-center pointer-events-none">
      <div className="pointer-events-auto max-w-md w-full page-card rounded-xl p-3.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm font-bold text-text">
          <RefreshCw className="w-4 h-4 text-primary shrink-0" strokeWidth={2.5} />
          <span>{t('app.updateAvailable')}</span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setNeedRefresh(false)}
            className="px-2.5 py-1.5 text-xs font-bold text-muted hover:text-text"
          >
            {t('app.dismiss')}
          </button>
          <button
            type="button"
            onClick={() => void updateServiceWorker(true)}
            className="px-3 py-1.5 rounded-lg bg-primary text-white text-xs font-extrabold"
          >
            {t('app.updateAction')}
          </button>
        </div>
      </div>
    </div>
  );
}
