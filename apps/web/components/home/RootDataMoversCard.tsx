'use client'

import { ArrowRight, TrendingDown, TrendingUp } from 'lucide-react'
import { useState } from 'react'
import type { MarketAsset } from '@zenkuu/data'

import { AssetLogo } from '@/components/asset/AssetLogo'
import { ChangeBadge } from '@/components/locale/ChangeBadge'
import { usePhrase } from '@/components/locale/ContentProvider'
import { Money } from '@/components/locale/Money'
import { Link } from '@/i18n/navigation'
import { assetHref } from '@/lib/asset-routes'

/**
 * Widget modulaire style RootData — Top Hausses / Top Baisses (onglets instantanés).
 */
export function RootDataMoversCard({
  gainers,
  losers,
}: {
  gainers: MarketAsset[]
  losers: MarketAsset[]
}) {
  const t = usePhrase()
  const [tab, setTab] = useState<'gainers' | 'losers'>('gainers')
  const list = (tab === 'gainers' ? gainers : losers).slice(0, 5)

  return (
    <section className="flex flex-col rounded-xl border border-border-subtle bg-surface/60 p-4 transition-colors hover:border-ink/15">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1 rounded-lg bg-surface-muted p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setTab('gainers')}
            className={`inline-flex items-center gap-1 rounded-[6px] px-2.5 py-1 font-semibold transition-all ${
              tab === 'gainers'
                ? 'bg-surface text-ink shadow-xs'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            <TrendingUp className="size-3.5 text-up" aria-hidden="true" />
            <span>{t('Hausses')}</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('losers')}
            className={`inline-flex items-center gap-1 rounded-[6px] px-2.5 py-1 font-semibold transition-all ${
              tab === 'losers'
                ? 'bg-surface text-ink shadow-xs'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            <TrendingDown className="size-3.5 text-down" aria-hidden="true" />
            <span>{t('Baisses')}</span>
          </button>
        </div>

        <Link
          href="/classements"
          className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted transition-colors hover:text-ink"
        >
          <span>{t('Tout voir')}</span>
          <ArrowRight className="size-3" aria-hidden="true" />
        </Link>
      </div>

      <ol className="flex flex-1 flex-col divide-y divide-border-subtle/60">
        {list.map((asset, index) => (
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
  )
}
