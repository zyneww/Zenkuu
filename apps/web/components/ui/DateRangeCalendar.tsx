'use client'

import { CalendarDays, Check, RotateCcw } from 'lucide-react'
import { useLocale } from 'next-intl'
import { enUS, es, de, fr, it, ja, ko, nl, pt, ru, tr, zhCN } from 'react-day-picker/locale'
import { useMemo, useState, useSyncExternalStore } from 'react'
import type { DateRange, Locale as DayPickerLocale } from 'react-day-picker'

import { usePhrase } from '@/components/locale/ContentProvider'
import { Calendar } from '@/components/ui/calendar'

const DAY_PICKER_LOCALES: Record<string, DayPickerLocale> = {
  fr,
  en: enUS,
  es,
  de,
  it,
  pt,
  nl,
  ja,
  ko,
  zh: zhCN,
  ru,
  tr,
}

/** `AAAA-MM-JJ` d'une date lue dans le fuseau local. */
export function toIsoDay(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

/** `AAAA-MM-JJ` → `Date` à midi local (évite les bascules DST). */
function fromIsoDay(iso: string): Date | undefined {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  if (!match) return undefined
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12)
}

function shiftDays(base: Date, delta: number): Date {
  const copy = new Date(base.getFullYear(), base.getMonth(), base.getDate(), 12)
  copy.setDate(copy.getDate() + delta)
  return copy
}

interface QuickPreset {
  id: string
  label: string
  compute: (today: Date) => { from: Date; to: Date }
}

const QUICK_PRESETS: QuickPreset[] = [
  {
    id: '7d',
    label: '7 derniers jours',
    compute: (today) => ({ from: shiftDays(today, -7), to: today }),
  },
  {
    id: '14d',
    label: '14 derniers jours',
    compute: (today) => ({ from: shiftDays(today, -14), to: today }),
  },
  {
    id: '30d',
    label: '30 derniers jours',
    compute: (today) => ({ from: shiftDays(today, -30), to: today }),
  },
  {
    id: '90d',
    label: '3 derniers mois',
    compute: (today) => ({ from: shiftDays(today, -90), to: today }),
  },
  {
    id: 'ytd',
    label: 'Depuis janvier',
    compute: (today) => ({ from: new Date(today.getFullYear(), 0, 1, 12), to: today }),
  },
  {
    id: '1y',
    label: '12 derniers mois',
    compute: (today) => ({ from: shiftDays(today, -365), to: today }),
  },
]

export function DateRangeCalendar({
  value,
  onChange,
  onClose,
}: {
  value: { from: string; to: string } | null
  onChange: (range: { from: string; to: string } | null) => void
  onClose?: () => void
}) {
  const locale = useLocale()
  const t = usePhrase()
  const today = useMemo(() => {
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12)
  }, [])
  const wide = useWideEnoughForTwoMonths()
  const dayPickerLocale = DAY_PICKER_LOCALES[locale] ?? fr

  const [draft, setDraft] = useState<DateRange | undefined>(() =>
    value ? { from: fromIsoDay(value.from), to: fromIsoDay(value.to) } : undefined,
  )
  const [month, setMonth] = useState<Date>(() => {
    if (value) {
      const start = fromIsoDay(value.from)
      if (start) return start
    }
    return wide
      ? new Date(today.getFullYear(), today.getMonth() - 1, 1, 12)
      : new Date(today.getFullYear(), today.getMonth(), 1, 12)
  })

  const effectiveFrom = draft?.from ? toIsoDay(draft.from) : null
  const effectiveTo = draft?.to ? toIsoDay(draft.to) : null
  const canApply = Boolean(draft?.from && draft?.to)

  const activePresetId = useMemo(() => {
    if (!effectiveFrom || !effectiveTo) return null
    for (const preset of QUICK_PRESETS) {
      const { from, to } = preset.compute(today)
      if (toIsoDay(from) === effectiveFrom && toIsoDay(to) === effectiveTo) {
        return preset.id
      }
    }
    return null
  }, [effectiveFrom, effectiveTo, today])

  const applyPreset = (preset: QuickPreset) => {
    const { from, to } = preset.compute(today)
    const next = { from: toIsoDay(from), to: toIsoDay(to) }
    setDraft({ from, to })
    setMonth(new Date(from.getFullYear(), from.getMonth(), 1, 12))
    onChange(next)
    onClose?.()
  }

  const commit = () => {
    if (!draft?.from || !draft?.to) return
    const [start, end] =
      draft.from <= draft.to ? [draft.from, draft.to] : [draft.to, draft.from]
    onChange({ from: toIsoDay(start), to: toIsoDay(end) })
    onClose?.()
  }

  const clear = () => {
    setDraft(undefined)
    onChange(null)
  }

  return (
    <div className="w-max max-w-[calc(100vw-2rem)] select-none overflow-hidden rounded-xl border border-border-subtle bg-overlay text-ink shadow-overlay">
      {/* ── En-tête : bornes sélectionnées ──────────────────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle bg-surface-muted/50 px-4 py-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-ink">
          <CalendarDays className="size-4 text-brand" aria-hidden="true" />
          <span>{t('Période personnalisée')}</span>
        </div>

        <div className="flex items-center gap-1.5 text-xs">
          <span
            className={`tabular inline-flex items-center rounded-md border px-2 py-1 font-medium ${
              effectiveFrom
                ? 'border-brand/40 bg-brand-soft/60 text-ink'
                : 'border-border-subtle bg-surface text-ink-muted'
            }`}
          >
            {effectiveFrom ? formatReadableDay(effectiveFrom, locale) : t('Date début')}
          </span>
          <span className="text-ink-muted" aria-hidden="true">
            →
          </span>
          <span
            className={`tabular inline-flex items-center rounded-md border px-2 py-1 font-medium ${
              effectiveTo
                ? 'border-brand/40 bg-brand-soft/60 text-ink'
                : 'border-border-subtle bg-surface text-ink-muted'
            }`}
          >
            {effectiveTo ? formatReadableDay(effectiveTo, locale) : t('Date fin')}
          </span>
        </div>
      </div>

      {/* ── Corps : raccourcis rapides + grille calendrier ──────────────── */}
      <div className="flex flex-col sm:flex-row">
        <div className="flex shrink-0 gap-1 overflow-x-auto border-b border-border-subtle p-2.5 sm:w-40 sm:flex-col sm:border-b-0 sm:border-r sm:p-3">
          <p className="hidden px-2 pb-1 text-[11px] font-semibold uppercase tracking-wide text-ink-muted sm:block">
            {t('Raccourcis')}
          </p>
          {QUICK_PRESETS.map((preset) => {
            const active = activePresetId === preset.id
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                className={`shrink-0 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition-colors ${
                  active
                    ? 'bg-brand-soft text-brand-strong'
                    : 'text-ink-secondary hover:bg-surface-hover hover:text-ink'
                }`}
              >
                {t(preset.label)}
              </button>
            )
          })}
        </div>

        <div className="flex flex-1 justify-center overflow-x-auto p-3 sm:p-4">
          <Calendar
            mode="range"
            locale={dayPickerLocale}
            month={month}
            onMonthChange={setMonth}
            selected={draft}
            disabled={{ after: today }}
            onSelect={(range) => setDraft(range)}
            numberOfMonths={wide ? 2 : 1}
            className="bg-transparent p-0 [--cell-size:--spacing(8)]"
          />
        </div>
      </div>

      {/* ── Pied : actions Réinitialiser & Appliquer ────────────────────── */}
      <div className="flex items-center justify-between gap-2 border-t border-border-subtle bg-surface-muted/40 px-4 py-2.5">
        <button
          type="button"
          onClick={clear}
          disabled={!value && !draft}
          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink disabled:pointer-events-none disabled:opacity-40"
        >
          <RotateCcw className="size-3.5" aria-hidden="true" />
          {t('Effacer')}
        </button>

        <div className="flex items-center gap-2">
          {onClose ? (
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-border-subtle bg-surface px-3 py-1.5 text-xs font-medium text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink"
            >
              {t('Annuler')}
            </button>
          ) : null}
          <button
            type="button"
            disabled={!canApply}
            onClick={commit}
            className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3.5 py-1.5 text-xs font-semibold text-on-brand transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Check className="size-3.5" aria-hidden="true" />
            {t('Appliquer')}
          </button>
        </div>
      </div>
    </div>
  )
}

const TWO_MONTHS_QUERY = '(min-width: 44rem)'

function subscribeToWidth(onChange: () => void): () => void {
  if (typeof window.matchMedia !== 'function') return () => {}
  const query = window.matchMedia(TWO_MONTHS_QUERY)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

function useWideEnoughForTwoMonths(): boolean {
  return useSyncExternalStore(
    subscribeToWidth,
    () => (typeof window.matchMedia === 'function' ? window.matchMedia(TWO_MONTHS_QUERY).matches : false),
    () => false,
  )
}

function formatReadableDay(iso: string, locale: string): string {
  const date = fromIsoDay(iso)
  if (!date) return iso
  return date.toLocaleDateString(locale, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}
