// i18next configuration: translations are bundled with the app and fall back to French.
import i18n from 'i18next'
import LanguageDetector from 'i18next-browser-languagedetector'
import { initReactI18next } from 'react-i18next'
import en from '@/locales/en.json'
import fr from '@/locales/fr.json'

import {
  DEFAULT_LANGUAGE,
  DEFAULT_NAMESPACE,
  FALLBACK_LANGUAGE,
  SUPPORTED_LANGUAGES,
  type SupportedLanguage,
} from './app'

const LANGUAGE_STORAGE_KEY = 'i18nextLng'

function isSupportedLanguage(language: string | null): language is SupportedLanguage {
  return SUPPORTED_LANGUAGES.some((supportedLanguage) => supportedLanguage === language)
}

function discardUnsupportedStoredLanguage(): void {
  if (typeof window === 'undefined') return

  try {
    const storedLanguage = window.localStorage.getItem(LANGUAGE_STORAGE_KEY)
    if (storedLanguage !== null && !isSupportedLanguage(storedLanguage)) {
      window.localStorage.removeItem(LANGUAGE_STORAGE_KEY)
    }
  } catch (error) {
    console.warn('Unable to validate the stored language preference:', error)
  }
}

function setDocumentLanguage(language: string): void {
  if (typeof document === 'undefined') return

  const baseLanguage = language.split('-')[0].toLowerCase()
  const supportedLanguage = SUPPORTED_LANGUAGES.find(
    (candidate) => candidate === baseLanguage,
  )
  document.documentElement.lang = supportedLanguage ?? DEFAULT_LANGUAGE
}

export async function initI18n(): Promise<void> {
  discardUnsupportedStoredLanguage()
  i18n.on('languageChanged', setDocumentLanguage)

  await i18n
    .use(LanguageDetector)
    .use(initReactI18next)
    .init({
      resources: {
        fr: { [DEFAULT_NAMESPACE]: fr },
        en: { [DEFAULT_NAMESPACE]: en },
      },
      supportedLngs: SUPPORTED_LANGUAGES,
      nonExplicitSupportedLngs: true,
      fallbackLng: FALLBACK_LANGUAGE,
      load: 'languageOnly',
      ns: DEFAULT_NAMESPACE,
      defaultNS: DEFAULT_NAMESPACE,
      keySeparator: '.',
      interpolation: {
        escapeValue: false,
      },
      detection: {
        order: ['localStorage', 'navigator', 'htmlTag'],
        caches: ['localStorage'],
        lookupLocalStorage: LANGUAGE_STORAGE_KEY,
      },
      saveMissing: import.meta.env.DEV,
      missingKeyHandler: (languages, namespace, key) => {
        if (import.meta.env.DEV) {
          console.warn(
            `[i18n] Missing key "${key}" in "${namespace}" for language(s):`,
            languages,
          )
        }
      },
    })

  setDocumentLanguage(i18n.resolvedLanguage ?? i18n.language ?? DEFAULT_LANGUAGE)
}

export default i18n
