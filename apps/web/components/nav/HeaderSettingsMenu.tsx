'use client'

import { ChevronRight, Settings } from 'lucide-react'
import { useLocale } from 'next-intl'
import { useEffect, useRef, useState } from 'react'

import { useCurrency } from '@/components/locale/CurrencyProvider'
import { usePhrase } from '@/components/locale/ContentProvider'
import { CurrencyBadge, LanguageFlagBadge } from '@/components/settings/FlagBadge'
import { getLanguage } from '@/components/settings/languages'
import type { PreferenceTab } from '@/components/settings/PreferenceOverlay'
import { useSettings } from '@/lib/stores/settings'

/**
 * Bouton paramètres façon CoinGecko (Photo 2) ouvrant un menu déroulant façon
 * RootData (Photo 3) :
 *   - Langue   → ouvre le sélecteur de langue
 *   - Devise   → pastille verte + code, ouvre le sélecteur de devise
 *   - Mode sombre → interrupteur direct clair / sombre
 */
export function HeaderSettingsMenu({
  onOpenPreference,
}: {
  onOpenPreference: (tab: PreferenceTab) => void
}) {
  const t = usePhrase()
  const locale = useLocale()
  const { currency } = useCurrency()
  const theme = useSettings((s) => s.theme)
  const setTheme = useSettings((s) => s.setTheme)

  const [open, setOpen] = useState(false)
  const [systemDark, setSystemDark] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (typeof window === 'undefined') return
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const sync = () => setSystemDark(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])

  useEffect(() => {
    if (!open) return
    function onPointerDown(event: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const isDark = theme === 'dark' || (theme === 'system' && systemDark)
  const languageLabel = getLanguage(locale)?.label ?? locale.toUpperCase()
  const currencyCode = currency.toUpperCase()

  const toggleDark = () => {
    setTheme(isDark ? 'light' : 'dark')
  }

  return (
    <div ref={rootRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={t('Paramètres')}
        aria-expanded={open}
        aria-haspopup="menu"
        title={t('Paramètres')}
        className={`inline-flex size-8 shrink-0 items-center justify-center rounded-lg border transition-all active:translate-y-px active:shadow-none sm:size-9 ${
          open
            ? 'border-brand/60 bg-surface-hover text-ink shadow-[0_2px_0_0_var(--color-brand)]'
            : 'border-border-subtle bg-surface text-ink-secondary shadow-[0_2px_0_0_var(--color-border-subtle)] hover:bg-surface-hover hover:text-ink'
        }`}
      >
        <Settings className="size-4 shrink-0" aria-hidden="true" />
      </button>

      {open ? (
        <div
          role="menu"
          aria-label={t('Paramètres')}
          className="zk-menu-in absolute right-0 top-full z-50 mt-2 w-64 rounded-xl border border-border-subtle bg-surface p-1.5 shadow-overlay"
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false)
              onOpenPreference('language')
            }}
            className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-surface-hover"
          >
            <span className="text-sm font-semibold text-ink">{t('Langue')}</span>
            <span className="flex items-center gap-1.5 text-sm text-ink-muted">
              <LanguageFlagBadge code={locale} size={18} />
              <span className="truncate">{languageLabel}</span>
              <ChevronRight className="size-4 shrink-0" aria-hidden="true" />
            </span>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false)
              onOpenPreference('currency')
            }}
            className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-surface-hover"
          >
            <span className="text-sm font-semibold text-ink">{t('Devise')}</span>
            <span className="flex items-center gap-1.5 text-sm text-ink-muted">
              <CurrencyBadge code={currencyCode} size={20} variant="rootdata" />
              <span className="font-medium">{currencyCode}</span>
              <ChevronRight className="size-4 shrink-0" aria-hidden="true" />
            </span>
          </button>

          <div className="my-1 border-t border-border-subtle" />

          <div className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5">
            <span className="text-sm font-semibold text-ink">{t('Mode sombre')}</span>
            <button
              type="button"
              role="switch"
              aria-checked={isDark}
              aria-label={t('Mode sombre')}
              onClick={toggleDark}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50 ${
                isDark
                  ? 'border-brand/60 bg-brand'
                  : 'border-border-subtle bg-surface-muted'
              }`}
            >
              <span
                aria-hidden="true"
                className={`pointer-events-none inline-block size-4.5 rounded-full shadow-xs transition-transform ${
                  isDark
                    ? 'translate-x-5 bg-on-brand'
                    : 'translate-x-0.5 bg-ink-secondary'
                }`}
              />
            </button>
          </div>
        </div>
      ) : null}
    </div>
  )
}
