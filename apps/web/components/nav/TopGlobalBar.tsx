'use client'

import type { GlobalMarketStats } from '@zenkuu/data'

import { Link } from '@/i18n/navigation'
import { ChangeBadge } from '@/components/locale/ChangeBadge'
import { Counter } from '@/components/locale/Counter'
import { Money } from '@/components/locale/Money'
import { usePhrase } from '@/components/locale/ContentProvider'

/**
 * Bandeau supérieur de statistiques globales — calqué sur les dimensions CoinGecko :
 * - Desktop (>= 1200px, `2lg`) : `order-1`, hauteur 52px (`2lg:h-[52px]`), au-dessus de la nav.
 * - Mobile / Tablette (< 1200px) : `order-2`, hauteur 32px (`h-8`), sous la nav, défilable.
 */
export function TopGlobalBar({ stats }: { stats: GlobalMarketStats | null }) {
  const t = usePhrase()

  const btc = stats?.dominance['btc']
  const eth = stats?.dominance['eth']

  return (
    <div
      data-global-stats-bar
      className="order-2 border-b border-border-subtle bg-canvas 2lg:order-1"
    >
      <div className="shell-header scrollbar-none flex h-8 items-center gap-4 overflow-x-auto whitespace-nowrap text-xs text-ink-muted 2lg:h-[52px] 2lg:gap-5">
        {stats ? (
          <>
            <span className="inline-flex shrink-0 items-center gap-1">
              <span>{t('Monnaies')}:</span>
              <Link
                href="/crypto"
                className="font-semibold text-ink transition-colors hover:text-brand-strong"
              >
                <Counter value={stats.activeAssets} />
              </Link>
            </span>

            {stats.activeMarkets !== undefined ? (
              <span className="inline-flex shrink-0 items-center gap-1">
                <span>{t('Plateformes')}:</span>
                <Link
                  href="/places"
                  className="font-semibold text-ink transition-colors hover:text-brand-strong"
                >
                  <Counter value={stats.activeMarkets} />
                </Link>
              </span>
            ) : null}

            <span className="inline-flex shrink-0 items-center gap-1.5">
              <span>{t('Capitalisation')}:</span>
              <Link
                href="/graphiques"
                className="font-semibold text-ink transition-colors hover:text-brand-strong"
              >
                <Money value={stats.totalMarketCap} from={stats.currency} compact />
              </Link>
              <ChangeBadge
                value={stats.marketCapChange24h}
                periodLabel="sur 24 heures"
              />
            </span>

            <span className="inline-flex shrink-0 items-center gap-1">
              <span>{t('Vol. 24 h')}:</span>
              <Link
                href="/graphiques"
                className="font-semibold text-ink transition-colors hover:text-brand-strong"
              >
                <Money value={stats.totalVolume24h} from={stats.currency} compact />
              </Link>
            </span>

            {btc !== undefined || eth !== undefined ? (
              <span className="inline-flex shrink-0 items-center gap-1">
                <span>{t('Dominance')}:</span>
                <Link
                  href="/graphiques/dominance"
                  className="inline-flex items-center gap-2 font-semibold text-ink transition-colors hover:text-brand-strong"
                >
                  {btc !== undefined ? <span>BTC {btc.toFixed(1)}%</span> : null}
                  {eth !== undefined ? <span>ETH {eth.toFixed(1)}%</span> : null}
                </Link>
              </span>
            ) : null}
          </>
        ) : (
          <div className="flex items-center gap-4">
            <Link href="/crypto" className="font-medium hover:text-ink">
              {t('Cryptomonnaies')}
            </Link>
            <Link href="/places" className="font-medium hover:text-ink">
              {t('Plateformes')}
            </Link>
            <Link href="/graphiques" className="font-medium hover:text-ink">
              {t('Graphiques')}
            </Link>
            <Link href="/graphiques/dominance" className="font-medium hover:text-ink">
              {t('Dominance')}
            </Link>
          </div>
        )}
      </div>
    </div>
  )
}
