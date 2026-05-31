import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { env } from '../../config/env';
import en from './locales/en/common.json';
import ptBR from './locales/pt-BR/common.json';
import es from './locales/es/common.json';

void i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: { common: en },
      'pt-BR': { common: ptBR },
      es: { common: es },
    },
    fallbackLng: env.VITE_DEFAULT_LOCALE,
    supportedLngs: env.supportedLocales,
    defaultNS: 'common',
    interpolation: {
      escapeValue: false,
    },
    detection: {
      order: ['localStorage', 'navigator'],
      caches: ['localStorage'],
    },
  });

export default i18n;
