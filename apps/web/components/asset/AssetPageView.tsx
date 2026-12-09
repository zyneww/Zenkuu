import { Suspense } from 'react'
import { notFound } from 'next/navigation'
import { getLocale } from 'next-intl/server'

import type { AssetClass, AssetDetail, AssetProfile, AssetTicker, MarketAsset } from '@zenkuu/data'
import {
  NEWS_POOL,
  findUniverseEntryBySymbol,
  getAsset,
  getAssetHistory,
  getAssetNews,
  getAssetProfile,
  getAssetTickers,
  getExchangeRates,
  getNews,
  getPeers,
  getSpotExchanges,
  getTrendingCryptoAssets,
} from '@zenkuu/data'
import { DB_ENABLED } from '@zenkuu/db'
import { EmptyState, SourceNote } from '@zenkuu/ui'

import { AssetAnalystView } from '@/components/asset/AssetAnalystView'
import { AssetBreadcrumb } from '@/components/asset/AssetBreadcrumb'
import { AssetChangeStrip } from '@/components/asset/AssetChangeStrip'
import { AssetCommunity } from '@/components/asset/AssetCommunity'
import { AssetComparisonWidget } from '@/components/asset/AssetComparisonWidget'
import { AssetConverterCard } from '@/components/asset/AssetConverterCard'
import { AssetDistributions } from '@/components/asset/AssetDistributions'
import { AssetExchangeTable } from '@/components/asset/AssetExchangeTable'
import { AssetFaq } from '@/components/asset/AssetFaq'
import { AssetHoldings, AssetProfileRail } from '@/components/asset/AssetHoldings'
import { AssetLayoutFrame } from '@/components/asset/AssetLayoutFrame'
import { AssetLeftRailInfo } from '@/components/asset/AssetLeftRailInfo'
import { AssetLiveRefresh } from '@/components/asset/AssetLiveRefresh'
import { AssetLogo } from '@/components/asset/AssetLogo'
import { AssetMarketSheet } from '@/components/asset/AssetMarketSheet'
import { AssetMarketStatus } from '@/components/asset/AssetMarketStatus'
import { AssetMetricRail } from '@/components/asset/AssetMetricRail'
import { AssetNewsAside } from '@/components/asset/AssetNewsAside'
import { AssetNewsRail } from '@/components/asset/AssetNewsRail'
import { AssetPeerGrid } from '@/components/asset/AssetPeerGrid'
import { AssetPerformanceMatrix } from '@/components/asset/AssetPerformanceMatrix'
import { AssetRangeBar } from '@/components/asset/AssetRangeBar'
import { AssetRecords } from '@/components/asset/AssetRecords'
import { AssetRootDataGauges } from '@/components/asset/AssetRootDataGauges'
import { AssetStickyBar } from '@/components/asset/AssetStickyBar'
import { AssetSupply } from '@/components/asset/AssetSupply'
import { AssetTabs } from '@/components/asset/AssetTabs'
import { AssetWorkspace } from '@/components/asset/AssetWorkspace'
import { LiveBinancePrice } from '@/components/asset/LiveBinancePrice'
import { PanelVisibilityProvider } from '@/components/asset/panel-visibility'
import { tradingViewMarketCapSymbol, tradingViewSymbol } from '@/components/asset/tradingview-symbol'
import { assetName } from '@/components/locale/assetName'
import { ChangeBadge } from '@/components/locale/ChangeBadge'
import { Money } from '@/components/locale/Money'
import { AssetJsonLd, BreadcrumbJsonLd } from '@/components/seo/JsonLd'
import { ReadingProgress } from '@/components/ui/ReadingProgress'
import { FollowAssetButton } from '@/components/watchlist/FollowAssetButton'
import { Link } from '@/i18n/navigation'
import type { MetricGroup } from '@/lib/asset-metrics'
import { assetPath, marketHref, marketPath } from '@/lib/asset-routes'
import { getContent, getPhrase } from '@/lib/content'
import { mentioning } from '@/lib/mentions'

const SERVER_RANGE_DAYS = 7
const RAIL_GROUPS = ['market', 'range', 'change'] as const satisfies readonly MetricGroup[]

const BENCHMARK_OPTIONS = [
  { id: 'bitcoin', label: 'Bitcoin', symbol: 'BTC' },
  { id: 'ethereum', label: 'Ethereum', symbol: 'ETH' },
]

export interface AssetPageViewProps {
  assetClass: AssetClass
  id: string
  searchParams?: Record<string, string | string[] | undefined>
}

/**
 * Fiche d'actif hybride CoinGecko (layout 3 colonnes exact — Photo 2) × RootData
 * (palette charbon/ambre, jauges de performance, TradingView chandeliers par défaut,
 * comparateur interactif, bloc Details/pilules — Photo 3).
 *
 * Chemin critique SSR réduit (cours + historique + taux + profil/tickers légers),
 * les flux lourds (actualités agrégées, comparables, places, tendances) sont streamés
 * en `<Suspense>` pour un TTFB et LCP immédiats.
 */
export async function AssetPageView({ assetClass, id }: AssetPageViewProps) {
  const [t, locale, fr, asset, history, rates, tickers, profileResult, peers] = await Promise.all([
    getPhrase(),
    getLocale(),
    getContent(),
    getAsset(id, assetClass, 'eur'),
    getAssetHistory(id, assetClass, SERVER_RANGE_DAYS, 'eur'),
    getExchangeRates(),
    getAssetTickers(id, assetClass, 'eur', 100),
    assetClass === 'stock' || assetClass === 'etf' || assetClass === 'index'
      ? getAssetProfile(id, assetClass)
      : null,
    getPeers(assetClass, id, 24),
  ])

  if (!asset.ok && asset.kind === 'notFound') notFound()

  if (!asset.ok) {
    return (
      <EmptyState
        title={fr.asset.notFoundTitle}
        description={asset.reason}
        source={asset.source?.label ?? null}
        tone="warning"
        action={
          <Link href={marketHref(assetClass)} className="text-sm font-medium text-ink underline">
            {fr.asset.backToRanking}
          </Link>
        }
      />
    )
  }

  const data = asset.data
  const isForex = assetClass === 'forex'
  const comparables = peers.ok ? peers.data : []
  const tickerRows = tickers.ok ? tickers.data : []
  const profile = profileResult?.ok ? profileResult.data : null
  const universeEntry = findUniverseEntryBySymbol(data.symbol)

  const about: { text: string; credit: 'source' | 'source-en' | 'zenkuu' } | null =
    data.description
      ? { text: data.description, credit: 'source' }
      : profile?.summary
        ? { text: profile.summary, credit: 'source-en' }
        : universeEntry?.about
          ? { text: universeEntry.about, credit: 'zenkuu' }
          : null

  const compareOptions = [
    ...(assetClass === 'crypto'
      ? BENCHMARK_OPTIONS.filter((entry) => entry.id !== data.id).map((entry) => {
          const known = comparables.find((peer) => peer.id === entry.id)
          return known?.image ? { ...entry, image: known.image } : entry
        })
      : []),
    ...comparables
      .filter(
        (peer) =>
          peer.id !== data.id && !BENCHMARK_OPTIONS.some((entry) => entry.id === peer.id),
      )
      .map((peer) => ({
        id: peer.id,
        label: peer.name,
        ...(peer.symbol ? { symbol: peer.symbol } : {}),
        ...(peer.image ? { image: peer.image } : {}),
      })),
  ]

  const leftRail = (
    <aside className="space-y-3">
      {/* 1. Fil d'Ariane en tête de colonne gauche (CoinGecko Photo 2) */}
      <AssetBreadcrumb assetClass={assetClass} id={data.id} name={data.name} />

      {/* 2. Identité + Prix live + Range 24h + Suivre posés à même le fond (sans boîte) */}
      <div className="space-y-3 pb-2">
        <div className="flex items-center gap-2.5">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-border-subtle bg-surface-muted">
            <AssetLogo asset={data} size={24} />
          </span>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <h1 className="truncate text-base font-bold text-ink">
                {assetName(data.name, assetClass, t)}
              </h1>
              <span className="text-xs font-medium uppercase text-ink-muted">{data.symbol}</span>
              {data.rank !== undefined ? (
                <span className="tabular rounded-control border border-[var(--rd-accent-border)] bg-[var(--rd-accent-soft)] px-1.5 py-0.5 text-[11px] font-semibold leading-none text-[var(--rd-accent)]">
                  #{data.rank}
                </span>
              ) : null}
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-ink-muted">
              {data.exchange ? <span className="font-medium">{data.exchange}</span> : null}
              <AssetMarketStatus asset={data} showPlace={false} />
            </div>
          </div>
        </div>

        {/* Prix principal + variation 24h */}
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-baseline gap-2">
            <span className="tabular text-3xl font-bold tracking-tight text-ink">
              {assetClass === 'crypto' ? (
                <LiveBinancePrice
                  symbol={data.symbol}
                  fallbackValue={data.price}
                  fallbackCurrency={data.currency}
                />
              ) : (
                <Money value={data.price} from={data.currency} asRate={isForex} />
              )}
            </span>
            <ChangeBadge
              value={data.change24h}
              periodLabel={data.changePeriodLabel ?? '24h'}
              size="md"
            />
          </div>

          <AssetRangeBar asset={data} isRate={isForex} />
        </div>

        {/* Bouton Suivre pleine largeur style CoinGecko */}
        <FollowAssetButton
          assetClass={assetClass}
          assetId={data.id}
          label={data.name}
          {...(data.symbol ? { symbol: data.symbol } : {})}
          path={assetPath(assetClass, data.id)}
          available={DB_ENABLED}
          fullWidth
        />
      </div>

      {/* 3. Liste dense de métriques + ratios boursiers + offre */}
      <AssetMetricRail asset={data} assetClass={assetClass} groups={RAIL_GROUPS} />
      {profile ? <AssetProfileRail profile={profile} /> : null}
      <AssetSupply asset={data} />

      {/* 4. Bloc Details / Liens pilules style RootData */}
      <AssetLeftRailInfo
        asset={data}
        assetClass={assetClass}
        profile={profile}
        summary={about?.text ?? null}
      />

      {/* 5. Convertisseur rapide dans le rail gauche (CoinGecko Photo 2) */}
      <AssetConverterCard asset={data} />
    </aside>
  )

  return (
    <div className="space-y-5" data-asset-page="">
      <AssetLiveRefresh />

      {asset.source ? (
        <AssetJsonLd
          name={data.name}
          symbol={data.symbol}
          path={assetPath(assetClass, data.id)}
          description={data.description}
          sourceName={asset.source.label}
          sourceUrl={asset.source.attributionUrl}
          updatedAt={data.lastUpdated}
        />
      ) : null}

      <BreadcrumbJsonLd
        items={[
          { name: fr.nav.home, path: '/' },
          { name: fr.assetClass[assetClass], path: marketPath(assetClass) },
          { name: data.name, path: assetPath(assetClass, data.id) },
        ]}
      />

      <AssetLayoutFrame
        rail={leftRail}
        identity={<AssetStickyBar asset={data} assetClass={assetClass} isRate={isForex} />}
        aside={
          <Suspense fallback={<NewsAsideSkeleton />}>
            <AssetNewsStream
              assetClass={assetClass}
              name={data.name}
              symbol={data.symbol}
              peers={comparables.filter((peer) => peer.id !== data.id)}
            />
          </Suspense>
        }
      >
        <div className="space-y-5">
          {/* 1. Onglets en tête de colonne centrale (CoinGecko Photo 2) */}
          <AssetTabs assetClass={assetClass} id={data.id} />

          {/* 2. Jauges de performance style RootData (100 % données réelles) */}
          <AssetRootDataGauges asset={data} assetClass={assetClass} profile={profile} />

          {/* 3. Graphique principal TradingView chandeliers par défaut (RootData Photo 3) */}
          <section className="space-y-3">
            <PanelVisibilityProvider visible>
              <AssetWorkspace
                asset={data}
                assetClass={assetClass}
                tradingViewSymbol={tradingViewSymbol(assetClass, data.symbol, tickerRows)}
                tradingViewMarketCapSymbol={tradingViewMarketCapSymbol(assetClass, data.symbol)}
                initialHistory={history.ok ? history.data : null}
                initialDays={SERVER_RANGE_DAYS}
                rates={rates.ok ? rates.data : null}
                compareOptions={compareOptions}
              />
            </PanelVisibilityProvider>

            {/* 4. Bandeau de variations 6 colonnes (RootData / CoinGecko) */}
            <AssetChangeStrip asset={data} />
          </section>

          {/* 5. Comparateur interactif style RootData (Photo 3) */}
          <AssetComparisonWidget asset={data} peers={comparables} />

          {/* 6. Blocs détaillés streamés en Suspense (Places, Répartitions, Performances, Records) */}
          <Suspense fallback={<SecondaryBlocksSkeleton />}>
            <AssetSecondarySections
              asset={data}
              assetClass={assetClass}
              comparables={comparables}
              tickerRows={tickerRows}
              profile={profile}
              historySource={history.ok ? history.source : null}
              about={about}
              locale={locale}
              assetSourceLabel={asset.source?.label}
              seeAllLabel={fr.home.seeAll}
            />
          </Suspense>
        </div>
      </AssetLayoutFrame>

      <ReadingProgress />
    </div>
  )
}

async function AssetNewsStream({
  assetClass,
  name,
  symbol,
  peers,
}: {
  assetClass: AssetClass
  name: string
  symbol: string
  peers: MarketAsset[]
}) {
  const [news, symbolNews] = await Promise.all([
    getNews(NEWS_POOL),
    getAssetNews(assetClass, symbol),
  ])

  const mentioned = news.ok
    ? mentioning(news.data, { name, ...(symbol ? { symbol } : {}) })
    : []

  const seenUrls = new Set<string>()
  const assetNews = [...(symbolNews.ok ? symbolNews.data : []), ...mentioned]
    .filter((item) => {
      if (seenUrls.has(item.url)) return false
      seenUrls.add(item.url)
      return true
    })
    .slice(0, 40)

  return (
    <AssetNewsAside count={assetNews.length} peers={peers}>
      <AssetNewsRail news={assetNews} name={name} />
    </AssetNewsAside>
  )
}

async function AssetSecondarySections({
  asset,
  assetClass,
  comparables,
  tickerRows,
  profile,
  historySource,
  about,
  locale,
  assetSourceLabel,
  seeAllLabel,
}: {
  asset: AssetDetail
  assetClass: AssetClass
  comparables: MarketAsset[]
  tickerRows: AssetTicker[]
  profile: AssetProfile | null
  historySource: { label: string; attributionUrl: string } | null
  about: { text: string; credit: 'source' | 'source-en' | 'zenkuu' } | null
  locale: string
  assetSourceLabel?: string | undefined
  seeAllLabel: string
}) {
  const [t, exchanges, trending] = await Promise.all([
    getPhrase(),
    assetClass === 'crypto' ? getSpotExchanges(250) : null,
    assetClass === 'crypto' ? getTrendingCryptoAssets('eur') : null,
  ])

  const exchangeImages: Record<string, string> = {}
  if (exchanges?.ok) {
    for (const place of exchanges.data) {
      if (place.image) exchangeImages[place.id] = place.image
    }
  }

  return (
    <div className="space-y-5">
      <AssetPerformanceMatrix
        asset={asset}
        benchmarks={comparables.filter((peer) =>
          BENCHMARK_OPTIONS.some((entry) => entry.id === peer.id),
        )}
      />

      <AssetRecords asset={asset} assetClass={assetClass} />

      <AssetExchangeTable tickers={tickerRows} logos={exchangeImages} />

      <AssetDistributions
        assetClass={assetClass}
        tickers={tickerRows}
        profile={profile}
        currency={asset.currency}
      />

      {profile ? <AssetHoldings profile={profile} assetName={asset.name} /> : null}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2 [&>*]:min-w-0">
        <AssetAnalystView profile={profile} currency={asset.currency} price={asset.price} />
        <AssetCommunity asset={asset} />
      </div>

      {historySource ? (
        <SourceNote
          strings={{ source: t('Source :'), dated: t('données du {date}') }}
          label={historySource.label}
          href={historySource.attributionUrl}
          updatedAt={asset.lastUpdated}
        />
      ) : null}

      <div className="grid gap-6 border-t border-border-subtle pt-6 xl:grid-cols-2 xl:items-start">
        <div className="space-y-6">
          {about ? (
            <section className="space-y-3">
              <h2 className="display-sm text-ink">
                {locale === 'fr'
                  ? `À propos ${frenchOf(asset.name)}`
                  : t('À propos de {nom}').replace('{nom}', asset.name)}
              </h2>
              <p className="max-w-xl whitespace-pre-line text-xs leading-[1.55] text-ink-muted">
                {about.text}
              </p>
              {about.credit === 'source-en' ? (
                <p className="text-micro text-ink-muted opacity-80">
                  {t('Résumé d’activité publié en anglais par {source}, repris sans traduction.').replace(
                    '{source}',
                    assetSourceLabel ?? t('la source'),
                  )}
                </p>
              ) : null}
              {about.credit === 'zenkuu' ? (
                <p className="text-micro text-ink-muted opacity-80">
                  {t(
                    'Présentation rédigée par ZENKUU : aucune source de cotation ne publie de notice pour cet instrument. Elle ne décrit que sa construction, jamais son niveau — le cours et les variations viennent, eux, de la source.',
                  )}
                </p>
              ) : null}
            </section>
          ) : null}

          <AssetMarketSheet asset={asset} assetClass={assetClass} profile={profile} />
        </div>

        <AssetFaq asset={asset} />
      </div>

      {trending?.ok && trending.data.some((entry) => entry.id !== asset.id) ? (
        <section className="space-y-3 border-t border-border-subtle pt-6">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="display-sm text-ink">{t('Tendances du moment')}</h2>
            <Link
              href="/classements"
              className="shrink-0 text-xs font-medium text-ink hover:text-[var(--rd-accent)] hover:underline"
            >
              {seeAllLabel}
            </Link>
          </div>
          <AssetPeerGrid
            peers={trending.data.filter((entry) => entry.id !== asset.id).slice(0, 6)}
          />
        </section>
      ) : null}
    </div>
  )
}

function NewsAsideSkeleton() {
  return (
    <aside className="hidden w-[288px] shrink-0 border-l border-border-subtle px-4 cg-wide:block">
      <div className="space-y-3 pt-2">
        <div className="h-7 w-full animate-pulse rounded-control bg-surface-muted" />
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="space-y-1.5 border-b border-border-subtle/60 pb-3">
            <div className="h-3 w-16 animate-pulse rounded bg-surface-muted" />
            <div className="h-4 w-full animate-pulse rounded bg-surface-muted" />
            <div className="h-3 w-24 animate-pulse rounded bg-surface-muted" />
          </div>
        ))}
      </div>
    </aside>
  )
}

function SecondaryBlocksSkeleton() {
  return (
    <div className="space-y-4">
      <div className="h-44 w-full animate-pulse rounded-card border border-border-subtle bg-surface" />
      <div className="h-56 w-full animate-pulse rounded-card border border-border-subtle bg-surface" />
    </div>
  )
}

function frenchOf(name: string): string {
  return /^[aeiouyàâéèêëîïôöûüh]/i.test(name) ? `d’${name}` : `de ${name}`
}
