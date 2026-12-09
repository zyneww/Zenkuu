'use client'

import {
  CalendarDays,
  Check,
  ChevronDown,
  Download,
  LineChart,
  Link2,
  Loader2,
  MoreVertical,
  Search,
  X,
} from 'lucide-react'
import { useLocale } from 'next-intl'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { AssetClass, MarketAsset } from '@zenkuu/data'

import { AssetLogo } from '@/components/asset/AssetLogo'
import { usePhrase } from '@/components/locale/ContentProvider'
import { DateRangeCalendar } from '@/components/ui/DateRangeCalendar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Separator } from '@/components/ui/separator'

export interface RangePreset {
  id: string
  label: string
  title?: string
  /** Profondeur en jours. `null` = toute l'histoire disponible. */
  days: number | null
}

export const RANGE_PRESETS: RangePreset[] = [
  { id: '1d', label: '24H', days: 1 },
  { id: '7d', label: '7D', days: 7 },
  { id: '1m', label: '1M', days: 30 },
  { id: '3m', label: '3M', days: 90 },
  { id: 'ytd', label: 'YTD', title: 'Depuis le 1ᵉʳ janvier', days: null },
  { id: '1y', label: '1Y', days: 365 },
  { id: 'max', label: 'Max', days: null },
]

/** Jours écoulés depuis le 1er janvier — recalculé, jamais figé. */
export function daysSinceJanuary(): number {
  const now = new Date()
  const january = new Date(now.getFullYear(), 0, 1)
  return Math.max(1, Math.ceil((now.getTime() - january.getTime()) / 86_400_000))
}

const ALLOWED_DEPTHS = [1, 7, 30, 90, 180, 365, 730, 1825, 3650]

export function snapToAllowedDepth(days: number): number {
  return ALLOWED_DEPTHS.find((allowed) => allowed >= days) ?? 3650
}

export type ExportFormat = 'png' | 'jpeg' | 'svg' | 'pdf'
export type ChartView = 'original' | 'tradingview' | 'depth'

export interface RenderOption {
  id: string
  label: string
  view: ChartView
  kind?: string
}

export interface CompareOption {
  id: string
  label: string
  symbol?: string
  image?: string
  assetClass?: AssetClass
}

export const COMPARE_MAX = 4

type SettingGroup = 'chart' | 'tooltip'

interface ChartToolbarProps {
  metric: string
  metricOptions: { key: string; label: string; available?: boolean }[]
  onMetricChange: (key: string) => void

  compareIds: string[]
  compareOptions: CompareOption[]
  onCompareChange: (ids: string[]) => void
  onCompareDiscover?: (option: CompareOption) => void
  selfId?: string

  compareMetrics: string[]
  onCompareMetricsChange: (keys: string[]) => void

  kind: string
  onKindChange: (key: string) => void

  view: ChartView
  onViewChange: (view: ChartView) => void
  renderOptions: RenderOption[]

  intervals: { id: string; label: string }[]
  intervalId: string | null
  onIntervalChange: (id: string | null) => void

  rangeId: string
  onRangeChange: (preset: RangePreset) => void
  customRange: { from: string; to: string } | null
  onCustomRange: (range: { from: string; to: string } | null) => void

  /** Conservé pour compatibilité API — la roue dentée est retirée de la barre CoinGecko. */
  settings?: {
    id: string
    label: string
    checked: boolean
    available?: boolean
    group?: SettingGroup
  }[]
  onSettingChange?: (id: string, next: boolean) => void

  onExport: (format: ExportFormat) => void
}

const OHLC_TOOLBAR_KINDS: ReadonlySet<string> = new Set(['candles', 'bars'])

const CLASS_BADGE_LABELS: Record<AssetClass, string> = {
  crypto: 'Crypto',
  stock: 'Action',
  etf: 'ETF',
  index: 'Indice',
  forex: 'Devise',
  commodity: 'Matière',
  nft: 'NFT',
}

/**
 * Barre d'outils graphique — géométrie exacte CoinGecko :
 *   Gauche : [Prix ▾] [Comparer ▾] [📈 | TV]
 *   Droite : [24H | 7D | 1M | 3M | YTD | 1Y | Max | 📅 | 🔗 | ⋮]
 * (Sans icône de réglages roue dentée, avec menus Comparer & Calendrier refondus.)
 */
export function ChartToolbar(props: ChartToolbarProps) {
  const t = usePhrase()
  const external = props.view !== 'original'
  const hasTradingView = props.renderOptions.some((entry) => entry.view === 'tradingview')
  const [copied, setCopied] = useState(false)

  const activeMetric =
    props.metricOptions.find((m) => m.key === props.metric) ?? props.metricOptions[0]

  const copyShareUrl = () => {
    if (typeof window === 'undefined') return
    const url = window.location.href
    void navigator.clipboard?.writeText(url).then(() => {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    })
  }

  return (
    <div className="@container mb-2.5">
      <div className="flex flex-wrap items-center justify-between gap-x-2.5 gap-y-2">
        {/* ── GAUCHE : [Prix ▾] [Comparer ▾] [📈 | TV] ────────────────────── */}
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          {props.metricOptions.length > 0 ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label={t('Grandeur tracée')}
                  className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-border-subtle/80 bg-surface-muted px-3 text-[13px] font-semibold text-ink transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 data-[state=open]:bg-surface-hover"
                >
                  <span>{activeMetric?.label ?? t('Prix')}</span>
                  <ChevronDown className="size-3.5 text-ink-muted" aria-hidden="true" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="start"
                sideOffset={6}
                className="min-w-[11rem] rounded-xl border-border-subtle bg-overlay p-1.5 shadow-overlay"
              >
                {props.metricOptions.map((entry) => {
                  const selected = entry.key === props.metric
                  const disabled = entry.available === false
                  return (
                    <DropdownMenuItem
                      key={entry.key}
                      disabled={disabled}
                      onSelect={() => {
                        if (!disabled) props.onMetricChange(entry.key)
                      }}
                      title={
                        disabled
                          ? t(
                              'La source ne publie pas d’historique de {grandeur} pour cet actif.',
                            ).replace('{grandeur}', entry.label.toLowerCase())
                          : undefined
                      }
                      className={`flex items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-[13px] font-medium ${
                        selected ? 'bg-surface-hover font-semibold text-ink' : 'text-ink-secondary'
                      }`}
                    >
                      <span>{entry.label}</span>
                      {selected ? (
                        <Check className="size-3.5 shrink-0 text-brand" aria-hidden="true" />
                      ) : null}
                    </DropdownMenuItem>
                  )
                })}
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null}

          <CompareMenu
            ids={props.compareIds}
            options={props.compareOptions}
            onChange={props.onCompareChange}
            {...(props.onCompareDiscover ? { onDiscover: props.onCompareDiscover } : {})}
            metrics={props.compareMetrics}
            {...(props.selfId ? { selfId: props.selfId } : {})}
          />

          {hasTradingView ? (
            <div
              role="group"
              aria-label={t('Moteur de tracé')}
              className="inline-flex h-9 shrink-0 items-center gap-0.5 rounded-lg border border-border-subtle/80 bg-surface-muted p-1"
            >
              <button
                type="button"
                onClick={() => props.onViewChange('original')}
                aria-pressed={!external}
                aria-label={t('Graphique ZENKUU')}
                title={t('Graphique ZENKUU')}
                className={`inline-flex h-7 w-8 items-center justify-center rounded-[6px] transition-all duration-150 ${
                  !external
                    ? 'bg-surface text-ink shadow-xs'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                <LineChart className="size-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => props.onViewChange('tradingview')}
                aria-pressed={external}
                aria-label="TradingView"
                title="TradingView"
                className={`inline-flex h-7 w-8 items-center justify-center rounded-[6px] transition-all duration-150 ${
                  external
                    ? 'bg-surface text-ink shadow-xs'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                <TradingViewMark active={external} />
              </button>
            </div>
          ) : null}
        </div>

        {/* ── DROITE : pastille unique [24H … Max | 📅 | 🔗 | ⋮] ─────────── */}
        <div
          aria-hidden={external}
          inert={external}
          className={`flex min-w-0 flex-wrap items-center justify-end gap-1.5 transition-opacity duration-200 ${
            external ? 'pointer-events-none invisible opacity-0' : 'visible opacity-100'
          }`}
        >
          {props.intervals.length > 0 &&
          (OHLC_TOOLBAR_KINDS.has(props.kind) || props.intervalId) ? (
            <div
              className="flex items-center gap-0.5 rounded-lg border border-border-subtle/80 bg-surface-muted p-1"
              role="group"
              aria-label={t('Pas de bougie')}
            >
              {props.intervals.map((interval) => (
                <button
                  key={interval.id}
                  type="button"
                  onClick={() => props.onIntervalChange(interval.id)}
                  aria-pressed={interval.id === props.intervalId}
                  className={`flex h-7 min-w-[2rem] items-center justify-center rounded-[6px] px-1.5 text-xs font-semibold transition-colors ${
                    interval.id === props.intervalId
                      ? 'bg-surface text-ink shadow-xs'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {interval.label}
                </button>
              ))}
            </div>
          ) : null}

          <div className="inline-flex flex-wrap items-center gap-0.5 rounded-lg border border-border-subtle/80 bg-surface-muted p-1">
            <div
              role="radiogroup"
              aria-label={t('Période affichée')}
              className="flex items-center gap-0.5"
            >
              {RANGE_PRESETS.map((preset) => {
                const active =
                  !props.customRange && !props.intervalId && props.rangeId === preset.id
                return (
                  <button
                    key={preset.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    title={preset.title ? t(preset.title) : undefined}
                    aria-label={preset.title ? t(preset.title) : preset.label}
                    onClick={() => {
                      props.onIntervalChange(null)
                      props.onRangeChange(preset)
                    }}
                    className={`tabular inline-flex h-7 items-center justify-center rounded-[6px] px-2 text-xs transition-all duration-150 ${
                      active
                        ? 'bg-surface font-semibold text-ink shadow-xs'
                        : 'font-medium text-ink-muted hover:text-ink'
                    }`}
                  >
                    {preset.label}
                  </button>
                )
              })}
            </div>

            <Separator orientation="vertical" className="mx-1 h-4 bg-border-subtle" />

            <DateRangePicker value={props.customRange} onChange={props.onCustomRange} />

            <button
              type="button"
              onClick={copyShareUrl}
              title={copied ? t('Lien copié !') : t('Copier le lien du graphique')}
              aria-label={copied ? t('Lien copié !') : t('Copier le lien du graphique')}
              className={`inline-flex size-7 items-center justify-center rounded-[6px] transition-colors ${
                copied
                  ? 'bg-brand-soft text-brand-strong'
                  : 'text-ink-muted hover:bg-surface-hover hover:text-ink'
              }`}
            >
              {copied ? (
                <Check className="size-3.5" aria-hidden="true" />
              ) : (
                <Link2 className="size-3.5" aria-hidden="true" />
              )}
            </button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  title={t('Exporter le graphique')}
                  aria-label={t('Exporter le graphique')}
                  className="inline-flex size-7 items-center justify-center rounded-[6px] text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink data-[state=open]:bg-surface data-[state=open]:text-ink"
                >
                  <MoreVertical className="size-3.5" aria-hidden="true" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                sideOffset={6}
                className="min-w-[13rem] rounded-xl border-border-subtle bg-overlay p-1.5 shadow-overlay"
              >
                <DropdownMenuLabel className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                  {t('Exporter le graphique')}
                </DropdownMenuLabel>
                {(['png', 'jpeg', 'svg', 'pdf'] as const).map((format) => (
                  <DropdownMenuItem
                    key={format}
                    onSelect={() => props.onExport(format)}
                    className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-[13px] font-medium text-ink-secondary hover:text-ink"
                  >
                    <Download className="size-3.5 text-ink-muted" aria-hidden="true" />
                    {t('Télécharger en {format}').replace('{format}', format.toUpperCase())}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>
    </div>
  )
}

/** Badge net « TV » façon CoinGecko pour l'interrupteur TradingView. */
function TradingViewMark({ active }: { active: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex h-4.5 min-w-5 items-center justify-center rounded-[4px] px-1 text-[10px] font-extrabold tracking-tighter ${
        active
          ? 'bg-ink text-canvas'
          : 'bg-ink-muted/20 text-ink-secondary'
      }`}
    >
      TV
    </span>
  )
}

/**
 * Menu Comparer entièrement refondu :
 * - Ouverture/fermeture propre au clic (plus de fermeture intempestive au survol).
 * - Puces des actifs déjà comparés avec retrait rapide + bouton « Tout effacer ».
 * - Recherche globale multi-actifs via `/api/recherche` (débattue) + Tendances / Pairs.
 */
function CompareMenu({
  ids,
  options,
  onChange,
  onDiscover,
  metrics,
  selfId,
}: {
  ids: string[]
  options: CompareOption[]
  onChange: (ids: string[]) => void
  onDiscover?: (option: CompareOption) => void
  metrics: string[]
  selfId?: string
}) {
  const t = usePhrase()
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)

  const [query, setQuery] = useState('')
  const [marked, setMarked] = useState(-1)
  const [trending, setTrending] = useState<CompareOption[] | null>(null)
  const trendingLoaded = useRef(false)

  const [remoteResults, setRemoteResults] = useState<CompareOption[]>([])
  const [searching, setSearching] = useState(false)
  const [discoveredMap, setDiscoveredMap] = useState<Record<string, CompareOption>>({})

  useEffect(() => {
    if (!open || trendingLoaded.current) return
    trendingLoaded.current = true

    fetch('/api/tendances')
      .then((response) => (response.ok ? response.json() : null))
      .then((payload) => {
        setTrending(
          ((payload?.trending ?? []) as MarketAsset[]).map((entry) => ({
            id: entry.id,
            label: entry.name,
            assetClass: 'crypto' as const,
            ...(entry.symbol ? { symbol: entry.symbol } : {}),
            ...(entry.image ? { image: entry.image } : {}),
          })),
        )
      })
      .catch(() => {
        trendingLoaded.current = false
        setTrending([])
      })
  }, [open])

  useEffect(() => {
    if (!open) return
    const trimmed = query.trim()
    if (trimmed.length < 2) return

    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      setSearching(true)
      fetch(`/api/recherche?q=${encodeURIComponent(trimmed)}`, { signal: controller.signal })
        .then((res) => (res.ok ? res.json() : null))
        .then(
          (payload: { crypto?: MarketAsset[]; autres?: MarketAsset[] } | null) => {
            if (!payload) return
            const merged = [...(payload.crypto ?? []), ...(payload.autres ?? [])]
            const seen = new Set<string>()
            const mapped: CompareOption[] = []
            for (const item of merged) {
              if (!item.id || item.id === selfId || seen.has(item.id)) continue
              seen.add(item.id)
              mapped.push({
                id: item.id,
                label: item.name,
                assetClass: item.assetClass,
                ...(item.symbol ? { symbol: item.symbol } : {}),
                ...(item.image ? { image: item.image } : {}),
              })
            }
            setRemoteResults(mapped)
          },
        )
        .catch(() => {
          /* Requête annulée ou hors ligne — le filtrage local reste disponible. */
        })
        .finally(() => setSearching(false))
    }, 220)

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [open, query, selfId])

  useEffect(() => {
    if (!open) return
    const frame = requestAnimationFrame(() => searchRef.current?.focus())

    function onPointerDown(event: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false)
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      cancelAnimationFrame(frame)
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  useEffect(() => {
    if (marked < 0) return
    const node = listRef.current?.querySelectorAll('button')[marked]
    node?.scrollIntoView({ block: 'nearest' })
  }, [marked])

  const used = ids.length + metrics.length
  const full = used >= COMPARE_MAX

  const catalogById = useMemo(() => {
    const map = new Map<string, CompareOption>()
    for (const item of options) map.set(item.id, item)
    for (const item of trending ?? []) if (!map.has(item.id)) map.set(item.id, item)
    for (const item of remoteResults) if (!map.has(item.id)) map.set(item.id, item)
    for (const item of Object.values(discoveredMap)) map.set(item.id, item)
    return map
  }, [options, trending, remoteResults, discoveredMap])

  const { entries, sectionTitle } = useMemo(() => {
    const trimmed = query.trim()
    const normalize = (value: string) =>
      value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

    const localPool: CompareOption[] = []
    const seen = new Set<string>()
    for (const item of [...options, ...(trending ?? [])]) {
      if (item.id === selfId || seen.has(item.id)) continue
      seen.add(item.id)
      localPool.push(item)
    }

    if (trimmed === '') {
      const trendList = (trending ?? []).filter((e) => e.id !== selfId)
      if (trendList.length > 0) {
        return { entries: trendList, sectionTitle: t('En tendance') }
      }
      return { entries: options.filter((e) => e.id !== selfId), sectionTitle: t('Comparables') }
    }

    const needle = normalize(trimmed)
    const combined: CompareOption[] = []
    const added = new Set<string>()
    for (const item of remoteResults) {
      if (item.id === selfId || added.has(item.id)) continue
      added.add(item.id)
      combined.push(item)
    }
    for (const item of localPool) {
      if (added.has(item.id)) continue
      if (
        normalize(item.label).includes(needle) ||
        (item.symbol ? normalize(item.symbol).includes(needle) : false)
      ) {
        added.add(item.id)
        combined.push(item)
      }
    }

    return { entries: combined, sectionTitle: t('Résultats') }
  }, [query, options, trending, remoteResults, selfId, t])

  function toggleAsset(entry: CompareOption) {
    if (ids.includes(entry.id)) {
      onChange(ids.filter((id) => id !== entry.id))
      return
    }
    if (full) return
    setDiscoveredMap((prev) => ({ ...prev, [entry.id]: entry }))
    onDiscover?.(entry)
    onChange([...ids, entry.id])
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="dialog"
        className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border px-3 text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 ${
          open || used > 0
            ? 'border-brand/50 bg-brand-soft text-brand-strong'
            : 'border-border-subtle/80 bg-surface-muted text-ink hover:bg-surface-hover'
        }`}
      >
        <span>{t('Comparer')}</span>
        {used > 0 ? (
          <span className="tabular inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-brand px-1 text-[11px] font-bold text-on-brand">
            {used}
          </span>
        ) : null}
        <ChevronDown
          className={`size-3.5 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          } ${used > 0 ? 'text-brand-strong' : 'text-ink-muted'}`}
          aria-hidden="true"
        />
      </button>

      {open ? (
        <div
          role="dialog"
          aria-label={t('Comparer avec un autre actif')}
          className="zk-menu-in absolute left-0 top-full z-50 mt-2 w-[20rem] max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-border-subtle bg-overlay shadow-overlay"
        >
          {/* En-tête + compteur */}
          <div className="flex items-center justify-between gap-2 border-b border-border-subtle bg-surface-muted/50 px-3.5 py-2.5">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-ink">{t('Comparer des actifs')}</span>
              <span className="tabular rounded-full bg-surface-active px-1.5 py-0.5 text-[11px] font-semibold text-ink-secondary">
                {used}/{COMPARE_MAX}
              </span>
            </div>
            {ids.length > 0 ? (
              <button
                type="button"
                onClick={() => onChange([])}
                className="text-[11px] font-medium text-ink-muted transition-colors hover:text-down"
              >
                {t('Tout effacer')}
              </button>
            ) : null}
          </div>

          {/* Puces des actifs déjà sélectionnés */}
          {ids.length > 0 ? (
            <div className="flex flex-wrap gap-1.5 border-b border-border-subtle px-3 py-2">
              {ids.map((id) => {
                const info = catalogById.get(id)
                return (
                  <span
                    key={id}
                    className="inline-flex items-center gap-1.5 rounded-full border border-brand/30 bg-brand-soft/60 py-0.5 pl-1.5 pr-1 text-xs font-medium text-ink"
                  >
                    {info ? (
                      <AssetLogo
                        asset={{
                          symbol: info.symbol ?? info.label,
                          name: info.label,
                          ...(info.image ? { image: info.image } : {}),
                          ...(info.assetClass ? { assetClass: info.assetClass } : {}),
                        }}
                        size={16}
                      />
                    ) : null}
                    <span className="max-w-[7rem] truncate uppercase">
                      {info?.symbol ?? info?.label ?? id}
                    </span>
                    <button
                      type="button"
                      onClick={() => onChange(ids.filter((item) => item !== id))}
                      aria-label={t('Retirer')}
                      className="inline-flex size-4 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-surface hover:text-ink"
                    >
                      <X className="size-3" aria-hidden="true" />
                    </button>
                  </span>
                )
              })}
            </div>
          ) : null}

          {/* Champ de recherche globale */}
          <div className="p-2.5 pb-1.5">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-ink-muted"
                aria-hidden="true"
              />
              <input
                ref={searchRef}
                type="search"
                value={query}
                onChange={(event) => {
                  const next = event.target.value
                  setQuery(next)
                  setMarked(-1)
                  if (next.trim().length < 2) {
                    setRemoteResults([])
                    setSearching(false)
                  }
                }}
                onKeyDown={(event) => {
                  if (event.key === 'ArrowDown') {
                    event.preventDefault()
                    setMarked((prev) => Math.min(prev + 1, entries.length - 1))
                    return
                  }
                  if (event.key === 'ArrowUp') {
                    event.preventDefault()
                    setMarked((prev) => Math.max(prev - 1, -1))
                    return
                  }
                  if (event.key === 'Enter') {
                    const entry = entries[marked]
                    if (!entry) return
                    event.preventDefault()
                    if (!ids.includes(entry.id) && full) return
                    toggleAsset(entry)
                  }
                }}
                placeholder={t('Rechercher crypto, action, or…')}
                aria-label={t('Rechercher un actif à comparer')}
                className="h-9 w-full rounded-lg border border-border-subtle bg-surface-muted pl-8 pr-8 text-[13px] text-ink placeholder:text-ink-muted focus:border-brand focus:bg-surface focus:outline-none"
              />
              {searching ? (
                <Loader2
                  className="absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 animate-spin text-ink-muted"
                  aria-hidden="true"
                />
              ) : query ? (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('')
                    searchRef.current?.focus()
                  }}
                  aria-label={t('Effacer')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-ink-muted hover:text-ink"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              ) : null}
            </div>
          </div>

          <p className="px-3.5 pb-1 pt-0.5 text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
            {sectionTitle}
          </p>

          <div
            ref={listRef}
            className="thin-scrollbar max-h-64 overflow-y-auto overscroll-contain px-2 pb-2"
          >
            {trending === null && query.trim() === '' ? (
              <p className="px-2 py-4 text-center text-xs text-ink-muted">{t('Chargement…')}</p>
            ) : null}

            {!(trending === null && query.trim() === '') && entries.length === 0 ? (
              <p className="px-2 py-4 text-center text-xs text-ink-muted">
                {searching ? t('Recherche…') : t('Aucun actif trouvé.')}
              </p>
            ) : null}

            {entries.map((entry, index) => {
              const selected = ids.includes(entry.id)
              const highlighted = index === marked
              return (
                <button
                  key={entry.id}
                  type="button"
                  disabled={!selected && full}
                  onClick={() => toggleAsset(entry)}
                  className={`flex h-9 w-full items-center gap-2.5 rounded-lg px-2 text-left text-[13px] text-ink transition-colors hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-40 ${
                    highlighted ? 'bg-surface-hover' : ''
                  }`}
                >
                  <span className="shrink-0">
                    <AssetLogo
                      asset={{
                        symbol: entry.symbol ?? entry.label,
                        name: entry.label,
                        ...(entry.image ? { image: entry.image } : {}),
                        ...(entry.assetClass ? { assetClass: entry.assetClass } : {}),
                      }}
                      size={20}
                    />
                  </span>

                  <span className="min-w-0 flex-1 truncate">
                    {entry.symbol ? (
                      <span className="font-semibold uppercase">{entry.symbol}</span>
                    ) : null}
                    <span className={entry.symbol ? 'ml-1.5 text-xs text-ink-muted' : 'font-medium'}>
                      {entry.label}
                    </span>
                  </span>

                  {entry.assetClass ? (
                    <span className="shrink-0 rounded bg-surface-muted px-1.5 py-0.5 text-[10px] font-medium text-ink-muted">
                      {t(CLASS_BADGE_LABELS[entry.assetClass])}
                    </span>
                  ) : null}

                  <span className="flex size-4 shrink-0 items-center justify-center">
                    {selected ? (
                      <span className="flex size-4 items-center justify-center rounded-full bg-brand text-on-brand">
                        <Check className="size-2.5" strokeWidth={3} aria-hidden="true" />
                      </span>
                    ) : (
                      <span className="size-4 rounded-full border border-border-subtle" />
                    )}
                  </span>
                </button>
              )
            })}
          </div>

          <p className="border-t border-border-subtle bg-surface-muted/40 px-3.5 py-2 text-[11px] leading-snug text-ink-muted">
            {t('Courbes en variation (%) depuis le début de la période.')}
          </p>
        </div>
      ) : null}
    </div>
  )
}

function DateRangePicker({
  value,
  onChange,
}: {
  value: { from: string; to: string } | null
  onChange: (range: { from: string; to: string } | null) => void
}) {
  const locale = useLocale()
  const t = usePhrase()
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    function onPointerDown(event: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false)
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

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        aria-haspopup="dialog"
        title={t('Choisir des dates précises')}
        aria-label={t('Choisir des dates précises')}
        className={`inline-flex h-7 items-center gap-1 rounded-[6px] px-1.5 text-xs transition-colors ${
          value || open
            ? 'bg-surface font-semibold text-ink shadow-xs'
            : 'text-ink-muted hover:bg-surface-hover hover:text-ink'
        }`}
      >
        <CalendarDays className="size-3.5 shrink-0" aria-hidden="true" />
        {value ? (
          <span className="tabular hidden lg:inline">{compactRange(value, locale)}</span>
        ) : null}
      </button>

      {open ? (
        <div className="zk-menu-in absolute right-0 top-full z-50 mt-2">
          <DateRangeCalendar
            value={value}
            onChange={onChange}
            onClose={() => setOpen(false)}
          />
        </div>
      ) : null}
    </div>
  )
}

function compactRange(range: { from: string; to: string }, locale: string): string {
  const format = (iso: string) => {
    const [year, month, day] = iso.split('-').map(Number)
    if (!year || !month || !day) return iso
    return new Date(year, month - 1, day, 12).toLocaleDateString(locale, {
      day: 'numeric',
      month: 'short',
    })
  }
  return `${format(range.from)} → ${format(range.to)}`
}
