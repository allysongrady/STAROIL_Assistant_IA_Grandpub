// Application-wide static configuration.
export const APP_CONFIG = {
  name: 'Star Oil',
  version: '0.1.0',
  defaultLanguage: 'fr',
  supportedLanguages: ['fr', 'en'],
  defaultNamespace: 'translation',
  storagePrefix: 'star-oil.',
} as const

// Flat aliases kept for modules consuming the constants directly.
export type SupportedLanguage = (typeof APP_CONFIG.supportedLanguages)[number]

export const SUPPORTED_LANGUAGES = APP_CONFIG.supportedLanguages

export const DEFAULT_LANGUAGE: SupportedLanguage = APP_CONFIG.defaultLanguage

export const FALLBACK_LANGUAGE: SupportedLanguage = APP_CONFIG.defaultLanguage

export const DEFAULT_NAMESPACE = APP_CONFIG.defaultNamespace
