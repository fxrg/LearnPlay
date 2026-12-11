import { BookOpen, Layers, Settings, Upload } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAppStore } from '@/stores/useAppStore';

export function BottomNav() {
  const { t } = useTranslation();
  const route = useAppStore((s) => s.route);
  const setRoute = useAppStore((s) => s.setRoute);
  const setCourseSwitcherOpen = useAppStore((s) => s.setCourseSwitcherOpen);
  const setSettingsOpen = useAppStore((s) => s.setSettingsOpen);

  return (
    <nav
      aria-label="Primary"
      className="fixed bottom-0 inset-x-0 z-30 bg-bg/95 backdrop-blur-sm border-t-2 border-border pb-[env(safe-area-inset-bottom)]"
    >
      <div className="max-w-md mx-auto h-16 px-2 grid grid-cols-4 gap-1">
        <button
          type="button"
          onClick={() => setRoute('map')}
          className={[
            'flex flex-col items-center justify-center gap-1 rounded-xl min-h-12 text-xs font-bold transition-colors',
            route === 'map' ? 'text-primary dark:text-[#A9A2FF]' : 'text-muted hover:text-text',
          ].join(' ')}
        >
          <Layers className="w-5 h-5" strokeWidth={2.5} />
          <span>{t('nav.path')}</span>
        </button>

        <button
          type="button"
          onClick={() => setRoute('upload')}
          className={[
            'flex flex-col items-center justify-center gap-1 rounded-xl min-h-12 text-xs font-bold transition-colors',
            route === 'upload' ? 'text-primary dark:text-[#A9A2FF]' : 'text-muted hover:text-text',
          ].join(' ')}
        >
          <Upload className="w-5 h-5" strokeWidth={2.5} />
          <span>{t('nav.upload')}</span>
        </button>

        <button
          type="button"
          onClick={() => setCourseSwitcherOpen(true)}
          className="flex flex-col items-center justify-center gap-1 rounded-xl min-h-12 text-xs font-bold text-muted hover:text-text transition-colors"
        >
          <BookOpen className="w-5 h-5" strokeWidth={2.5} />
          <span>{t('nav.courses')}</span>
        </button>

        <button
          type="button"
          onClick={() => setSettingsOpen(true)}
          className="flex flex-col items-center justify-center gap-1 rounded-xl min-h-12 text-xs font-bold text-muted hover:text-text transition-colors"
        >
          <Settings className="w-5 h-5" strokeWidth={2.5} />
          <span>{t('nav.settings')}</span>
        </button>
      </div>
    </nav>
  );
}
