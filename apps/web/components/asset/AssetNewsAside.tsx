'use client'

import { useState } from 'react'

import type { MarketAsset } from '@zenkuu/data'

import { AssetLogo } from '@/components/asset/AssetLogo'
import { CollapsibleRightSidebar } from '@/components/layout/CollapsibleRightSidebar'
import { ChangeBadge } from '@/components/locale/ChangeBadge'
import { usePhrase } from '@/components/locale/ContentProvider'
import { Money } from '@/components/locale/Money'
import { Link } from '@/i18n/navigation'
import { assetHref } from '@/lib/asset-routes'

/**
 * Colonne droite d'une fiche actif — géométrie exacte CoinGecko (Photo 2 zone verte),
 * habillée dans le thème charbon/ambre RootData avec onglets « Insights » & « Similaires ».
 */
export function AssetNewsAside({
  children,
  count,
  peers = [],
}: {
  children: React.ReactNode
  count: number
  peers?: MarketAsset[]
}) {
  const t = usePhrase()
  const [tab, setTab] = useState<'insights' | 'peers'>('insights')

  return (
    <CollapsibleRightSidebar
      ariaLabel={t('Actualités de l’actif')}
      title={t('Insights')}
      tabLabel={t('Insights')}
      count={count}
    >
      {peers.length > 0 ? (
        <div className="mb-3 flex items-center gap-1 rounded-control border border-border-subtle bg-surface-muted p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setTab('insights')}
            className={`flex-1 rounded-[6px] px-2.5 py-1 font-semibold transition-colors ${
              tab === 'insights'
                ? 'bg-surface text-ink shadow-xs'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            {t('Actualités')}
            {count > 0 ? ` (${count})` : ''}
          </button>
          <button
            type="button"
            onClick={() => setTab('peers')}
            className={`flex-1 rounded-[6px] px-2.5 py-1 font-semibold transition-colors ${
              tab === 'peers'
                ? 'bg-surface text-ink shadow-xs'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            {t('Similaires')}
          </button>
        </div>
      ) : null}

      {tab === 'insights' ? (
        children
      ) : (
        <ul className="divide-y divide-border-subtle/70">
          {peers.slice(0, 12).map((peer) => (
            <li key={peer.id}>
              <Link
                href={assetHref(peer.assetClass, peer.id)}
                className="flex items-center justify-between gap-2 py-2.5 transition-colors hover:text-[var(--rd-accent)]"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <AssetLogo asset={peer} size={20} />
                  <span className="min-w-0">
                    <span className="block truncate text-xs font-semibold text-ink">
                      {peer.name}
                    </span>
                    <span className="block text-[11px] uppercase text-ink-muted">
                      {peer.symbol}
                    </span>
                  </span>
                </span>
                <span className="shrink-0 text-right">
                  <span className="tabular block text-xs font-semibold text-ink">
                    <Money value={peer.price} from={peer.currency} />
                  </span>
                  <ChangeBadge value={peer.change24h} size="sm" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </CollapsibleRightSidebar>
  )
}
