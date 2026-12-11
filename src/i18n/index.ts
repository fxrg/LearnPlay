import i18n from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { initReactI18next } from 'react-i18next';
import ar from './ar.json';
import en from './en.json';
import type { AppLanguage } from '@/types/progress';

export function applyDocumentLanguage(lang: AppLanguage): void {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
}

void i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: en },
      ar: { translation: ar },
    },
    fallbackLng: 'en',
    supportedLngs: ['en', 'ar'],
    interpolation: {
      escapeValue: false,
    },
    detection: {
      order: ['localStorage', 'navigator'],
      caches: ['localStorage'],
      lookupLocalStorage: 'learnplay_lang',
    },
  });

const initialLang: AppLanguage = i18n.language?.startsWith('ar') ? 'ar' : 'en';
applyDocumentLanguage(initialLang);

i18n.on('languageChanged', (lng) => {
  applyDocumentLanguage(lng.startsWith('ar') ? 'ar' : 'en');
});

export default i18n;
