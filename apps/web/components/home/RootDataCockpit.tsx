import {
  Activity,
  ArrowRight,
  BarChart3,
  Flame,
  Gauge,
  Globe2,
  Layers,
  PieChart,
} from 'lucide-react'
import { getLocale } from 'next-intl/server'

import {
  getCategories,
  getCryptoOverview,
  getSentiment,
  getTrendingCryptoAssets,
  type DataResult,
  type GlobalMarketStats,
} from '@zenkuu/data'

import { AssetLogo } from '@/components/asset/AssetLogo'
import { ROWS } from '@/components/home/overview-rows'
import { RootDataMoversCard } from '@/components/home/RootDataMoversCard'
import { ChangeBadge } from '@/components/locale/ChangeBadge'
import { Money } from '@/components/locale/Money'
import { SafeAvatar } from '@/components/ui/SafeAvatar'
import { Link, type AppHref } from '@/i18n/navigation'
import { assetHref } from '@/lib/asset-routes'
import { getPhrase } from '@/lib/content'
import { getFormatters } from '@/lib/formatters'

const ASSET_SHORTCUTS: { label: string; href: AppHref }[] = [
  { label: 'Cryptomonnaies', href: '/crypto' },
  { label: 'Actions', href: '/actions' },
  { label: 'ETF', href: '/etf' },
  { label: 'Indices', href: '/indices' },
  { label: 'Devises', href: '/devises' },
  { label: 'Matières premières', href: '/matieres-premieres' },
]

/**
 * Cockpit d'accueil style RootData, 100 % alimenté par les sources réelles ZENKUU :
 *   1. En-tête éditorial + raccourcis des 6 classes d'actifs.
 *   2. Bandeau « Hot Tags / Tendances 24h » cliquables.
 *   3. Rangée de 4 indicateurs macro (Cap. globale, Vol. 24h, Dominance BTC/ETH, Fear & Greed).
 *   4. Grille modulaire 3 widgets (Top Hausses/Baisses, Secteurs & Écosystèmes, Tendances 24h).
 */
export async function RootDataCockpit({
  globals,
}: {
  globals: DataResult<GlobalMarketStats>
}) {
  const [locale, t, nombres, overview, trendingRes, categoriesRes, sentimentRes] =
    await Promise.all([
      getLocale(),
      getPhrase(),
      getFormatters(),
      getCryptoOverview('eur', ROWS),
      getTrendingCryptoAssets('eur'),
      getCategories(),
      getSentiment(),
    ])

  const stats = globals.ok ? globals.data : null
  const gainers = overview.ok ? overview.data.gainers : []
  const losers = overview.ok ? overview.data.losers : []
  const topAssets = overview.ok ? overview.data.topByMarketCap : []
  const trending =
    trendingRes.ok && trendingRes.data.length > 0 ? trendingRes.data : topAssets.slice(0, 8)
  const topSectors = categoriesRes.ok
    ? categoriesRes.data.filter((cat) => (cat.marketCap ?? 0) > 0).slice(0, 5)
    : []
  const sentiment = sentimentRes.ok ? sentimentRes.data : null

  const btcDom = stats?.dominance?.btc ?? stats?.dominance?.BTC
  const ethDom = stats?.dominance?.eth ?? stats?.dominance?.ETH

  return (
    <div className="flex flex-col gap-5">
      {/* ── 1. En-tête + Raccourcis multi-classes ────────────────────────── */}
      <header className="flex flex-col gap-4 pt-1">
        <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-end">
          <div className="max-w-2xl space-y-1.5">
            <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-[1.75rem]">
              {t('Cours et intelligence des marchés en temps réel')}
            </h1>
            <p className="text-sm leading-relaxed text-ink-muted">
              {stats
                ? t(
                    'Suivez {count} actifs crypto et marchés traditionnels en direct — données rafraîchies toutes les trois minutes.',
                  ).replace('{count}', stats.activeAssets.toLocaleString(locale))
                : t(
                    'Suivez les cryptomonnaies, actions, ETF, indices, devises et matières premières en temps réel.',
                  )}
            </p>
          </div>

          <nav
            aria-label={t('Classes d’actifs')}
            className="scrollbar-none flex shrink-0 items-center gap-1.5 overflow-x-auto pb-0.5"
          >
            {ASSET_SHORTCUTS.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className="inline-flex h-7.5 shrink-0 items-center whitespace-nowrap rounded-full border border-border-subtle bg-surface px-2.5 text-[11.5px] font-medium text-ink-secondary transition-colors hover:border-ink/25 hover:bg-surface-hover hover:text-ink"
              >
                {t(item.label)}
              </Link>
            ))}
          </nav>
        </div>

        {/* ── 2. Bandeau Hot Tags / Tendances façon RootData ─────────────── */}
        {trending.length > 0 ? (
          <div className="flex items-center gap-2 overflow-x-auto pb-0.5 scrollbar-none">
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-surface-muted px-2.5 py-1 text-xs font-semibold text-ink">
              <Flame className="size-3.5 text-[#f59e0b]" aria-hidden="true" />
              <span>{t('Tendances')}</span>
            </span>

            {trending.slice(0, 7).map((asset) => (
              <Link
                key={asset.id}
                href={assetHref(asset.assetClass, asset.id)}
                prefetch={false}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border-subtle bg-surface/80 py-1 pl-1.5 pr-2.5 text-xs transition-colors hover:border-brand/40 hover:bg-surface-hover"
              >
                <AssetLogo asset={asset} size={18} />
                <span className="font-semibold uppercase text-ink">{asset.symbol}</span>
                {asset.change24h !== undefined ? (
                  <span
                    className={`tabular font-medium ${
                      asset.change24h >= 0 ? 'text-up' : 'text-down'
                    }`}
                  >
                    {asset.change24h >= 0 ? '+' : ''}
                    {asset.change24h.toFixed(1)}%
                  </span>
                ) : null}
              </Link>
            ))}
          </div>
        ) : null}
      </header>

      {/* ── 3. Rangée de 4 KPI Macro (plat sur canvas, bordures nettes) ──── */}
      {stats ? (
        <section
          aria-label={t('Indicateurs macroéconomiques')}
          className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4"
        >
          <div className="flex flex-col justify-between gap-2 rounded-xl border border-border-subtle bg-surface/60 px-4 py-3.5">
            <div className="flex items-center justify-between text-xs font-medium text-ink-muted">
              <span>{t('Capitalisation globale')}</span>
              <Globe2 className="size-3.5 opacity-70" aria-hidden="true" />
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="tabular text-lg font-bold tracking-tight text-ink">
                <Money value={stats.totalMarketCap} from={stats.currency} compact />
              </span>
              <ChangeBadge value={stats.marketCapChange24h} size="sm" />
            </div>
          </div>

          <div className="flex flex-col justify-between gap-2 rounded-xl border border-border-subtle bg-surface/60 px-4 py-3.5">
            <div className="flex items-center justify-between text-xs font-medium text-ink-muted">
              <span>{t('Volume 24 h')}</span>
              <BarChart3 className="size-3.5 opacity-70" aria-hidden="true" />
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="tabular text-lg font-bold tracking-tight text-ink">
                <Money value={stats.totalVolume24h} from={stats.currency} compact />
              </span>
              {stats.activeMarkets ? (
                <span className="tabular text-xs text-ink-muted">
                  {stats.activeMarkets.toLocaleString(locale)} {t('places')}
                </span>
              ) : null}
            </div>
          </div>

          <div className="flex flex-col justify-between gap-2 rounded-xl border border-border-subtle bg-surface/60 px-4 py-3.5">
            <div className="flex items-center justify-between text-xs font-medium text-ink-muted">
              <span>{t('Dominance')}</span>
              <PieChart className="size-3.5 opacity-70" aria-hidden="true" />
            </div>
            <div className="space-y-1.5">
              <div className="tabular flex items-baseline gap-3 text-sm font-bold text-ink">
                <span>
                  BTC <span className="text-brand-strong">{btcDom ? `${btcDom.toFixed(1)}%` : '—'}</span>
                </span>
                <span className="text-ink-secondary">
                  ETH {ethDom ? `${ethDom.toFixed(1)}%` : '—'}
                </span>
              </div>
              {btcDom ? (
                <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
                  <span
                    className="h-full bg-brand"
                    style={{ width: `${Math.min(100, btcDom)}%` }}
                  />
                  {ethDom ? (
                    <span
                      className="h-full bg-[#3b82f6]"
                      style={{ width: `${Math.min(100 - btcDom, ethDom)}%` }}
                    />
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>

          <Link
            href="/sentiment"
            className="group flex flex-col justify-between gap-2 rounded-xl border border-border-subtle bg-surface/60 px-4 py-3.5 transition-colors hover:border-ink/20 hover:bg-surface-hover/50"
          >
            <div className="flex items-center justify-between text-xs font-medium text-ink-muted">
              <span>{t('Fear & Greed')}</span>
              <Gauge className="size-3.5 opacity-70 group-hover:text-brand" aria-hidden="true" />
            </div>
            {sentiment ? (
              <div className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="tabular text-lg font-bold tracking-tight text-ink">
                    {sentiment.value}
                    <span className="text-xs font-normal text-ink-muted">/100</span>
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${sentimentTone(
                      sentiment.value,
                    )}`}
                  >
                    {t(sentiment.classification)}
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
                  <span
                    className="block h-full rounded-full bg-gradient-to-r from-down via-gold to-up"
                    style={{ width: `${Math.min(100, Math.max(4, sentiment.value))}%` }}
                  />
                </div>
              </div>
            ) : (
              <span className="text-sm font-medium text-ink-muted">—</span>
            )}
          </Link>
        </section>
      ) : null}

      {/* ── 4. Grille modulaire 3 widgets RootData ───────────────────────── */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        {/* Widget 1 : Top Hausses / Top Baisses */}
        <RootDataMoversCard gainers={gainers} losers={losers} />

        {/* Widget 2 : Secteurs & Écosystèmes */}
        <section className="flex flex-col rounded-xl border border-border-subtle bg-surface/60 p-4 transition-colors hover:border-ink/15">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-1.5 text-[13.5px] font-semibold text-ink">
              <Layers className="size-4 text-brand" aria-hidden="true" />
              <span>{t('Secteurs & Écosystèmes')}</span>
            </h2>
            <Link
              href="/categories"
              className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted transition-colors hover:text-ink"
            >
              <span>{t('Explorer')}</span>
              <ArrowRight className="size-3" aria-hidden="true" />
            </Link>
          </div>

          <ol className="flex flex-1 flex-col divide-y divide-border-subtle/60">
            {topSectors.map((sector) => (
              <li key={sector.id}>
                <Link
                  href={{ pathname: '/categories/[id]', params: { id: sector.id } }}
                  prefetch={false}
                  className="group -mx-1.5 flex items-center justify-between gap-2.5 rounded-lg px-1.5 py-2 transition-colors hover:bg-surface-hover"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2.5">
                    <div className="flex shrink-0 -space-x-1.5">
                      {(sector.topAssets ?? []).slice(0, 3).map((src, idx) => (
                        <SafeAvatar
                          key={`${sector.id}-${idx}`}
                          src={src}
                          name={sector.topAssetIds?.[idx] ?? sector.name}
                          size={20}
                          className="ring-2 ring-surface"
                        />
                      ))}
                    </div>
                    <span className="truncate text-[13px] font-semibold text-ink transition-colors group-hover:text-brand">
                      {sector.name}
                    </span>
                  </div>

                  <div className="flex shrink-0 items-center gap-2.5">
                    <span className="tabular text-xs font-medium text-ink-secondary">
                      {sector.marketCap
                        ? nombres.currency(sector.marketCap, 'USD', { compact: true })
                        : '—'}
                    </span>
                    <span className="w-[4.2rem] text-right">
                      <ChangeBadge value={sector.marketCapChange24h} size="sm" />
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ol>
        </section>

        {/* Widget 3 : Tendances 24h */}
        <section className="flex flex-col rounded-xl border border-border-subtle bg-surface/60 p-4 transition-colors hover:border-ink/15">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-1.5 text-[13.5px] font-semibold text-ink">
              <Activity className="size-4 text-[#f59e0b]" aria-hidden="true" />
              <span>{t('Tendances 24 h')}</span>
            </h2>
            <Link
              href="/nouvelles-cotations"
              className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted transition-colors hover:text-ink"
            >
              <span>{t('Nouveautés')}</span>
              <ArrowRight className="size-3" aria-hidden="true" />
            </Link>
          </div>

          <ol className="flex flex-1 flex-col divide-y divide-border-subtle/60">
            {trending.slice(0, 5).map((asset, index) => (
              <li key={asset.id}>
                <Link
                  href={assetHref(asset.assetClass, asset.id)}
                  prefetch={false}
                  className="group -mx-1.5 flex items-center gap-2.5 rounded-lg px-1.5 py-2 transition-colors hover:bg-surface-hover"
                >
                  <span className="tabular w-4 shrink-0 text-center text-[11px] font-semibold text-ink-muted">
                    {index + 1}
                  </span>
                  <AssetLogo asset={asset} size={22} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-semibold leading-tight text-ink transition-colors group-hover:text-brand">
                      {asset.name}
                    </span>
                    <span className="block truncate text-[11px] font-medium uppercase leading-tight text-ink-muted">
                      {asset.symbol}
                    </span>
                  </span>
                  <span className="tabular shrink-0 text-right text-xs font-medium text-ink-secondary">
                    <Money value={asset.price} from={asset.currency} />
                  </span>
                  <span className="w-[4.4rem] shrink-0 text-right">
                    <ChangeBadge value={asset.change24h} size="sm" />
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  )
}

function sentimentTone(value: number): string {
  if (value >= 60) return 'bg-up-soft text-up'
  if (value <= 40) return 'bg-down-soft text-down'
  return 'bg-gold-soft text-gold-strong'
}
