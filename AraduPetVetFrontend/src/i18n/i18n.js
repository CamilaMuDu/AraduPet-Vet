import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import esCommon from './locales/es/common.json';
import enCommon from './locales/en/common.json';
import esAuth from './locales/es/auth.json';
import enAuth from './locales/en/auth.json';
import esCatalog from './locales/es/catalog.json';
import esLegacy from './locales/es/legacy.json';
import esManagement from './locales/es/management.json';
import esBilling from './locales/es/billing.json';
import esReservations from './locales/es/reservations.json';
import enCatalog from './locales/en/catalog.json';
import enLegacy from './locales/en/legacy.json';
import enManagement from './locales/en/management.json';
import enBilling from './locales/en/billing.json';
import enReservations from './locales/en/reservations.json';
import esDashboard from './locales/es/dashboard.json';
import enDashboard from './locales/en/dashboard.json';

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      es: { common: esCommon, auth: esAuth, catalog: esCatalog, reservations: esReservations, billing: esBilling, management: esManagement, legacy: esLegacy, dashboard: esDashboard },
      en: { common: enCommon, auth: enAuth, catalog: enCatalog, reservations: enReservations, billing: enBilling, management: enManagement, legacy: enLegacy, dashboard: enDashboard },
    },
    fallbackLng: 'es',
    supportedLngs: ['es', 'en'],
    defaultNS: 'common',
    ns: ['common', 'auth', 'catalog', 'reservations', 'billing', 'management', 'legacy', 'dashboard'],
    interpolation: { escapeValue: false },
    detection: {
      order: ['localStorage'],
      lookupLocalStorage: 'aradupet-idioma',
      caches: ['localStorage'],
    },
    react: { useSuspense: false },
  });

i18n.on('languageChanged', (language) => {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = language.startsWith('en') ? 'en' : 'es';
  }
});

if (typeof document !== 'undefined') {
  document.documentElement.lang = i18n.resolvedLanguage === 'en' ? 'en' : 'es';
}

export default i18n;
