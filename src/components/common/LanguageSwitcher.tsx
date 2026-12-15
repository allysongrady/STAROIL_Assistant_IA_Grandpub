// Language switcher: compact dropdown to keep the navbar airy.
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Check, ChevronDown, Globe } from 'lucide-react'
import {
  DEFAULT_LANGUAGE,
  SUPPORTED_LANGUAGES,
  type SupportedLanguage,
} from '@/config/app'
import { cn } from '@/lib/utils'

const LANGUAGE_LABELS: Record<string, string> = {
  fr: 'Français',
  en: 'English',
}

export function LanguageSwitcher() {
  const { i18n } = useTranslation()
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  const currentLang = SUPPORTED_LANGUAGES.includes(
    i18n.resolvedLanguage as (typeof SUPPORTED_LANGUAGES)[number],
  )
    ? (i18n.resolvedLanguage as (typeof SUPPORTED_LANGUAGES)[number])
    : DEFAULT_LANGUAGE

  const handleLanguageChange = async (language: SupportedLanguage) => {
    try {
      await i18n.changeLanguage(language)
      setOpen(false)
    } catch (error) {
      console.error('Failed to change application language:', error)
    }
  }

  useEffect(() => {
    if (!open) return
    const handlePointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open ])

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={i18n.t('footer.language')}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          'inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-semibold transition-colors',
          open ? 'bg-accent text-brand' : 'text-muted-foreground hover:text-foreground',
        )}
      >
        <Globe className="size-4" aria-hidden="true" />
        <span className="uppercase">{currentLang}</span>
        <ChevronDown className={cn('size-3.5 transition-transform', open && 'rotate-180')} aria-hidden="true" />
      </button>

      {open && (
        <ul
          role="menu"
          aria-label={i18n.t('footer.language')}
          className="absolute right-0 top-full z-50 mt-2 w-44 overflow-hidden rounded-xl border bg-popover p-1 shadow-lg"
        >
          {SUPPORTED_LANGUAGES.map((lang) => (
            <li key={lang} role="none">
              <button
                type="button"
                role="menuitemradio"
                aria-checked={currentLang === lang}
                onClick={() => void handleLanguageChange(lang)}
                className={cn(
                  'flex min-h-11 w-full items-center gap-2 rounded-lg px-3 text-sm font-medium transition-colors',
                  currentLang === lang ? 'text-brand' : 'text-foreground hover:bg-accent',
                )}
              >
                <span className="w-4">
                  {currentLang === lang && <Check className="size-4" aria-hidden="true" />}
                </span>
                {LANGUAGE_LABELS[lang] ?? lang.toUpperCase()}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
