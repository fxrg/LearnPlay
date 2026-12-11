import { Globe, Moon, Sun, Volume2, VolumeX } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Sheet } from '@/components/ui/Sheet';
import { useAppStore } from '@/stores/useAppStore';

export function SettingsSheet() {
  const { t, i18n } = useTranslation();
  const open = useAppStore((s) => s.settingsOpen);
  const setOpen = useAppStore((s) => s.setSettingsOpen);
  const theme = useAppStore((s) => s.theme);
  const setTheme = useAppStore((s) => s.setTheme);
  const muted = useAppStore((s) => s.muted);
  const toggleMute = useAppStore((s) => s.toggleMute);

  const currentLang = i18n.language?.startsWith('ar') ? 'ar' : 'en';

  const changeLanguage = (lang: 'ar' | 'en') => {
    void i18n.changeLanguage(lang);
  };

  return (
    <Sheet open={open} onClose={() => setOpen(false)} title={t('settings.title')}>
      <div className="space-y-5">
        {/* Language Toggle */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm font-extrabold text-text">
            <Globe className="w-4 h-4 text-primary" strokeWidth={2.5} />
            <span>{t('settings.language')}</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => changeLanguage('en')}
              className={[
                'min-h-12 rounded-xl border-2 font-bold text-sm transition-colors',
                currentLang === 'en' ? 'option-selected' : 'bg-bg border-border text-text hover:bg-surface',
              ].join(' ')}
            >
              English (LTR)
            </button>
            <button
              type="button"
              onClick={() => changeLanguage('ar')}
              className={[
                'min-h-12 rounded-xl border-2 font-bold text-sm transition-colors',
                currentLang === 'ar' ? 'option-selected' : 'bg-bg border-border text-text hover:bg-surface',
              ].join(' ')}
            >
              العربية (RTL)
            </button>
          </div>
        </div>

        {/* Theme Toggle */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm font-extrabold text-text">
            {theme === 'dark' ? (
              <Moon className="w-4 h-4 text-primary" strokeWidth={2.5} />
            ) : (
              <Sun className="w-4 h-4 text-primary" strokeWidth={2.5} />
            )}
            <span>{t('settings.theme')}</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setTheme('light')}
              className={[
                'min-h-12 rounded-xl border-2 font-bold text-sm flex items-center justify-center gap-2 transition-colors',
                theme === 'light' ? 'option-selected' : 'bg-bg border-border text-text hover:bg-surface',
              ].join(' ')}
            >
              <Sun className="w-4 h-4" strokeWidth={2.5} />
              <span>{t('settings.light')}</span>
            </button>
            <button
              type="button"
              onClick={() => setTheme('dark')}
              className={[
                'min-h-12 rounded-xl border-2 font-bold text-sm flex items-center justify-center gap-2 transition-colors',
                theme === 'dark' ? 'option-selected' : 'bg-bg border-border text-text hover:bg-surface',
              ].join(' ')}
            >
              <Moon className="w-4 h-4" strokeWidth={2.5} />
              <span>{t('settings.dark')}</span>
            </button>
          </div>
        </div>

        {/* Sound Toggle */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm font-extrabold text-text">
            {muted ? (
              <VolumeX className="w-4 h-4 text-muted" strokeWidth={2.5} />
            ) : (
              <Volume2 className="w-4 h-4 text-primary" strokeWidth={2.5} />
            )}
            <span>{t('settings.sound')}</span>
          </div>
          <button
            type="button"
            onClick={toggleMute}
            className="w-full min-h-12 px-4 rounded-xl border-2 border-border bg-bg hover:bg-surface flex items-center justify-between text-sm font-bold text-text"
          >
            <span>{muted ? t('settings.soundOff') : t('settings.soundOn')}</span>
            {muted ? (
              <VolumeX className="w-5 h-5 text-muted" strokeWidth={2.5} />
            ) : (
              <Volume2 className="w-5 h-5 text-success" strokeWidth={2.5} />
            )}
          </button>
        </div>
      </div>
    </Sheet>
  );
}
