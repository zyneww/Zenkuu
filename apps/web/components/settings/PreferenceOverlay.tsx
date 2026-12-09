'use client'

import { Check, CheckCircle2, Search } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import { CURRENCIES, currencyName, type CurrencyGroup } from '@zenkuu/data/currencies'

import { usePhrase } from '@/components/locale/ContentProvider'
import { useCurrency } from '@/components/locale/CurrencyProvider'
import { CurrencyBadge, LanguageFlagBadge } from '@/components/settings/FlagBadge'
import { LANGUAGES } from '@/components/settings/languages'
import { useLanguageChoice } from '@/components/settings/useLanguageChoice'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'
import { useRestitutionDuFocus } from '@/components/ui/focus-restitution'
import { ScrollArea } from '@/components/ui/scroll-area'

export type PreferenceTab = 'language' | 'currency'

const CURRENCY_GROUPS: readonly { id: CurrencyGroup; label: string }[] = [
  { id: 'suggested', label: 'Devises suggérées' },
  { id: 'fiat', label: 'Devises fiat' },
  { id: 'crypto', label: 'Cryptomonnaies' },
  { id: 'commodity', label: 'Matières premières' },
]

const POPULAR_LANGUAGE_CODES = new Set([
  'fr',
  'en',
  'es',
  'de',
  'pt-BR',
  'ru',
  'vi',
  'pl',
])

function currencySymbolOf(code: string): string {
  const upper = code.toUpperCase()
  const known: Record<string, string> = {
    USD: '$',
    EUR: '€',
    GBP: '£',
    JPY: '¥',
    CNY: '¥',
    KRW: '₩',
    CHF: 'Fr',
    CAD: '$',
    AUD: '$',
    NZD: '$',
    HKD: '$',
    SGD: 'S$',
    TWD: 'NT$',
    VND: '₫',
    BRL: 'R$',
    PLN: 'zł',
    RUB: '₽',
    TRY: '₺',
    INR: '₹',
    ILS: '₪',
    THB: '฿',
    PHP: '₱',
    SEK: 'kr',
    NOK: 'kr',
    DKK: 'kr',
    CZK: 'Kč',
    HUF: 'Ft',
    ZAR: 'R',
    MXN: '$',
    MYR: 'RM',
    IDR: 'Rp',
    PKR: 'Rs',
    CLP: '$',
  }
  if (known[upper]) return known[upper]
  try {
    const part = new Intl.NumberFormat('en', {
      style: 'currency',
      currency: upper,
      currencyDisplay: 'narrowSymbol',
    })
      .formatToParts(0)
      .find((entry) => entry.type === 'currency')?.value
    return part ?? upper
  } catch {
    return upper
  }
}

interface CurrencyItem {
  code: string
  name: string
  symbol: string
  selected: boolean
}

interface LanguageItem {
  code: string
  displayCode: string
  label: string
  selected: boolean
}

/**
 * Modale de préférences distincte selon le réglage ouvert :
 * - `currency` : style RootData (titre Devise, recherche pleine largeur,
 *   Devises suggérées + Devises fiat en grille 4 colonnes, icônes rondes + Nom + CODE - Symbole,
 *   coche circulaire verte).
 * - `language` : style CoinGecko (titre Choisir la langue, recherche pleine largeur,
 *   Langues populaires + Toutes les langues séparées par un filet horizontal, 13 langues traduites).
 */
export function PreferenceOverlay({
  tab,
  onTabChange,
  onClose,
}: {
  tab: PreferenceTab | null
  onTabChange: (tab: PreferenceTab) => void
  onClose: () => void
}) {
  void onTabChange
  const t = usePhrase()
  const [query, setQuery] = useState('')
  const { language, setLanguage } = useLanguageChoice()
  const { currency, setCurrency, available } = useCurrency()

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- réinitialise le filtre à chaque ouverture/bascule
    setQuery('')
  }, [tab])

  const currencyGroups = useMemo(() => {
    if (tab !== 'currency') return []
    const usable = new Set(available)
    const needle = query.trim().toLowerCase()

    return CURRENCY_GROUPS.map((group) => {
      const items: CurrencyItem[] = CURRENCIES.filter(
        (meta) => meta.group === group.id && usable.has(meta.code),
      )
        .map((meta) => ({
          code: meta.code,
          name: currencyName(meta.code, language),
          symbol: currencySymbolOf(meta.code),
          selected: meta.code === currency,
        }))
        .filter((item) =>
          needle ? `${item.code} ${item.name} ${item.symbol}`.toLowerCase().includes(needle) : true,
        )

      return { title: t(group.label), items }
    }).filter((group) => group.items.length > 0)
  }, [tab, available, currency, language, query, t])

  const languageGroups = useMemo(() => {
    if (tab !== 'language') return []
    const needle = query.trim().toLowerCase()
    const translated = LANGUAGES.filter((entry) => entry.ready)

    const toItem = (entry: (typeof LANGUAGES)[number]): LanguageItem => ({
      code: entry.code,
      displayCode: entry.code.toUpperCase(),
      label: entry.label,
      selected: entry.code === language,
    })

    const matches = (item: LanguageItem) =>
      needle ? `${item.code} ${item.label}`.toLowerCase().includes(needle) : true

    const popular = translated
      .filter((entry) => POPULAR_LANGUAGE_CODES.has(entry.code))
      .map(toItem)
      .filter(matches)

    const others = translated
      .filter((entry) => !POPULAR_LANGUAGE_CODES.has(entry.code))
      .map(toItem)
      .filter(matches)

    const out: { title: string; items: LanguageItem[] }[] = []
    if (popular.length > 0) out.push({ title: t('Langues populaires'), items: popular })
    if (others.length > 0) out.push({ title: t('Toutes les langues'), items: others })
    return out
  }, [tab, language, query, t])

  const restitution = useRestitutionDuFocus()
  if (!tab) return null

  const isCurrency = tab === 'currency'
  const isEmpty = isCurrency ? currencyGroups.length === 0 : languageGroups.length === 0

  return (
    <Dialog open onOpenChange={(next) => !next && onClose()}>
      <DialogContent
        {...restitution}
        className="max-w-4xl gap-0 overflow-hidden rounded-2xl border border-border-subtle bg-surface p-0 shadow-overlay sm:max-w-4xl"
      >
        {/* En-tête distinct : RootData (Currency) ou CoinGecko (Select Language) */}
        <div
          className={`flex items-center justify-between px-6 pb-3 pt-5 ${
            isCurrency ? 'border-b border-border-subtle' : ''
          }`}
        >
          <DialogTitle className="text-lg font-bold tracking-tight text-ink sm:text-xl">
            {isCurrency ? t('Devise') : t('Choisir la langue')}
          </DialogTitle>
        </div>

        <div className="space-y-5 px-6 pb-6 pt-4">
          {/* Champ de recherche pleine largeur */}
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t('Rechercher…')}
              aria-label={isCurrency ? t('Rechercher une devise') : t('Rechercher une langue')}
              className="h-10 w-full rounded-lg border border-border-subtle bg-canvas/70 pl-10 pr-4 text-sm text-ink outline-none transition-colors placeholder:text-ink-muted focus:border-brand/70"
            />
          </div>

          {isEmpty ? (
            <Empty className="py-10">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <Search />
                </EmptyMedia>
                <EmptyTitle className="text-sm">{t('Aucun résultat')}</EmptyTitle>
                <EmptyDescription>
                  {isCurrency
                    ? t('Aucune devise ne correspond à cette recherche.')
                    : t('Aucune langue ne correspond à cette recherche.')}
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : isCurrency ? (
            /* ── MENU DEVISE FAÇON ROOTDATA (Photo 2) ───────────────────────── */
            <ScrollArea className="max-h-[58vh] pr-2">
              <div className="space-y-6">
                {currencyGroups.map((group) => (
                  <section key={group.title} className="space-y-2.5">
                    <h3 className="text-xs font-medium text-ink-muted">{group.title}</h3>
                    <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                      {group.items.map((item) => (
                        <li key={item.code}>
                          <button
                            type="button"
                            onClick={() => {
                              setCurrency(item.code)
                              onClose()
                            }}
                            aria-pressed={item.selected}
                            className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors duration-150 ${
                              item.selected
                                ? 'bg-surface-hover ring-1 ring-border-subtle'
                                : 'hover:bg-surface-hover/65'
                            }`}
                          >
                            <CurrencyBadge code={item.code} size={32} variant="rootdata" />

                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-[13px] font-semibold leading-snug text-ink">
                                {item.name}
                              </span>
                              <span className="tabular block text-xs text-ink-muted">
                                {item.code} - {item.symbol}
                              </span>
                            </span>

                            {item.selected ? (
                              <CheckCircle2
                                className="size-4 shrink-0 text-emerald-500"
                                aria-hidden="true"
                              />
                            ) : null}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </div>
            </ScrollArea>
          ) : (
            /* ── MENU LANGUE FAÇON COINGECKO (Photo 3) ─────────────────────── */
            <ScrollArea className="max-h-[58vh] pr-2">
              <div className="space-y-6">
                {languageGroups.map((group) => (
                  <section key={group.title} className="space-y-3">
                    <div className="flex items-center gap-3">
                      <h3 className="shrink-0 text-xs font-medium text-ink-muted">
                        {group.title}
                      </h3>
                      <span className="h-px flex-1 bg-border-subtle" aria-hidden="true" />
                    </div>
                    <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                      {group.items.map((item) => (
                        <li key={item.code}>
                          <button
                            type="button"
                            onClick={() => {
                              setLanguage(item.code)
                              onClose()
                            }}
                            aria-pressed={item.selected}
                            className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left transition-colors duration-150 ${
                              item.selected
                                ? 'bg-surface-hover ring-1 ring-border-subtle'
                                : 'hover:bg-surface-hover/65'
                            }`}
                          >
                            <LanguageFlagBadge code={item.code} size={20} />
                            <span className="w-10 shrink-0 text-xs font-medium uppercase text-ink-muted">
                              {item.displayCode}
                            </span>
                            <span className="min-w-0 flex-1 truncate text-sm font-semibold text-ink">
                              {item.label}
                            </span>
                            {item.selected ? (
                              <Check
                                className="size-4 shrink-0 text-emerald-500"
                                strokeWidth={2.5}
                                aria-hidden="true"
                              />
                            ) : null}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </div>
            </ScrollArea>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
