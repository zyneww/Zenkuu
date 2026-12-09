'use client'

import { ArrowUpRight, Plus, X } from 'lucide-react'
import { useMemo, useState } from 'react'

import type { MarketAsset } from '@zenkuu/data'

import { AssetLogo } from '@/components/asset/AssetLogo'
import { ChangeBadge } from '@/components/locale/ChangeBadge'
import { usePhrase } from '@/components/locale/ContentProvider'
import { Money } from '@/components/locale/Money'
import { useFormatters } from '@/components/locale/useFormatters'
import { Link } from '@/i18n/navigation'
import { assetHref } from '@/lib/asset-routes'

const MAX_SELECTED = 4

/**
 * Widget Comparateur interactif style RootData (« Comparison » — Photo 3).
 *
 * Alimenté à 100 % par les `peers` déjà chargés côté serveur (zéro requête supplémentaire).
 * L'actif de la fiche reste épinglé ; l'utilisateur ajoute/retire jusqu'à 4 comparables.
 */
export function AssetComparisonWidget({
  asset,
  peers,
}: {
  asset: MarketAsset
  peers: MarketAsset[]
}) {
  const t = usePhrase()
  const nombres = useFormatters()

  const candidates = useMemo(
    () => peers.filter((peer) => peer.id !== asset.id),
    [peers, asset.id],
  )

  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    candidates.slice(0, 3).map((peer) => peer.id),
  )
  const [pickerOpen, setPickerOpen] = useState(false)

  if (candidates.length === 0) return null

  const selectedPeers = selectedIds
    .map((id) => candidates.find((peer) => peer.id === id))
    .filter((peer): peer is MarketAsset => peer !== undefined)

  const rows = [asset, ...selectedPeers]
  const remaining = candidates.filter((peer) => !selectedIds.includes(peer.id))
  const hasMarketCap = rows.some((row) => typeof row.marketCap === 'number')
  const hasVolume = rows.some((row) => typeof row.volume24h === 'number')

  function addPeer(id: string) {
    setSelectedIds((prev) => (prev.includes(id) || prev.length >= MAX_SELECTED ? prev : [...prev, id]))
    setPickerOpen(false)
  }

  function removePeer(id: string) {
    setSelectedIds((prev) => prev.filter((item) => item !== id))
  }

  return (
    <section aria-labelledby="rd-comparison-title" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="rd-comparison-title" className="text-base font-semibold text-ink">
          {t('Comparaison')}
        </h2>

        <Link
          href="/comparateur"
          className="inline-flex items-center gap-1 rounded-control border border-border-subtle bg-surface px-2.5 py-1 text-xs font-medium text-ink-muted transition-colors hover:border-[var(--rd-accent)] hover:text-ink"
        >
          {t('Ouvrir le comparateur')}
          <ArrowUpRight className="size-3.5" aria-hidden="true" />
        </Link>
      </div>

      {/* Pilules des actifs comparés + bouton « + Ajouter un actif » façon RootData */}
      <div className="relative flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-control border border-[var(--rd-accent-border)] bg-[var(--rd-accent-soft)] px-2.5 py-1 text-xs font-semibold text-ink">
          <AssetLogo asset={asset} size={16} />
          <span>{asset.name}</span>
          <span className="uppercase text-ink-muted">{asset.symbol}</span>
        </span>

        {selectedPeers.map((peer) => (
          <span
            key={peer.id}
            className="inline-flex items-center gap-1.5 rounded-control border border-border-subtle bg-surface px-2.5 py-1 text-xs font-medium text-ink"
          >
            <AssetLogo asset={peer} size={16} />
            <span>{peer.name}</span>
            <button
              type="button"
              onClick={() => removePeer(peer.id)}
              aria-label={`${t('Retirer')} ${peer.name}`}
              className="rounded p-0.5 text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink"
            >
              <X className="size-3" aria-hidden="true" />
            </button>
          </span>
        ))}

        {selectedPeers.length < MAX_SELECTED && remaining.length > 0 ? (
          <div className="relative">
            <button
              type="button"
              onClick={() => setPickerOpen((open) => !open)}
              className="inline-flex items-center gap-1 rounded-control border border-dashed border-[var(--rd-accent-border)] bg-surface px-2.5 py-1 text-xs font-medium text-[var(--rd-accent)] transition-colors hover:bg-[var(--rd-accent-soft)]"
            >
              <Plus className="size-3.5" aria-hidden="true" />
              {t('Ajouter un actif')}
            </button>

            {pickerOpen ? (
              <div className="zk-menu-in absolute left-0 top-full z-30 mt-1.5 max-h-56 w-56 origin-top-left overflow-y-auto rounded-card border border-border-subtle bg-surface p-1 shadow-overlay">
                {remaining.slice(0, 12).map((peer) => (
                  <button
                    key={peer.id}
                    type="button"
                    onClick={() => addPeer(peer.id)}
                    className="flex w-full items-center gap-2 rounded-control px-2.5 py-1.5 text-left text-xs text-ink transition-colors hover:bg-surface-muted"
                  >
                    <AssetLogo asset={peer} size={16} />
                    <span className="min-w-0 flex-1 truncate font-medium">{peer.name}</span>
                    <span className="shrink-0 uppercase text-ink-muted">{peer.symbol}</span>
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="overflow-x-auto rounded-card border border-border-subtle bg-surface">
        <table className="w-full min-w-[36rem] border-collapse text-xs">
          <thead>
            <tr className="border-b border-border-subtle bg-surface-muted/60">
              <th scope="col" className="px-3.5 py-2.5 text-left font-medium text-ink-muted">
                {t('Actif')}
              </th>
              <th scope="col" className="px-3.5 py-2.5 text-right font-medium text-ink-muted">
                {t('Cours')}
              </th>
              <th scope="col" className="px-3.5 py-2.5 text-right font-medium text-ink-muted">
                {t('24 h')}
              </th>
              <th scope="col" className="px-3.5 py-2.5 text-right font-medium text-ink-muted">
                {t('7 j')}
              </th>
              {hasMarketCap ? (
                <th scope="col" className="px-3.5 py-2.5 text-right font-medium text-ink-muted">
                  {t('Capitalisation')}
                </th>
              ) : null}
              {hasVolume ? (
                <th scope="col" className="px-3.5 py-2.5 text-right font-medium text-ink-muted">
                  {t('Vol. 24 h')}
                </th>
              ) : null}
              {hasMarketCap && typeof asset.marketCap === 'number' ? (
                <th scope="col" className="px-3.5 py-2.5 text-right font-medium text-ink-muted">
                  {t('Taille relative')}
                </th>
              ) : null}
            </tr>
          </thead>

          <tbody>
            {rows.map((row) => {
              const isCurrent = row.id === asset.id
              const ratio =
                isCurrent || typeof row.marketCap !== 'number' || typeof asset.marketCap !== 'number'
                  ? undefined
                  : row.marketCap / asset.marketCap

              return (
                <tr
                  key={row.id}
                  className={`border-b border-border-subtle/80 last:border-b-0 ${
                    isCurrent ? 'bg-[var(--rd-accent-soft)]' : 'hover:bg-surface-hover/50'
                  }`}
                >
                  <td className="px-3.5 py-2.5">
                    <span className="flex items-center gap-2">
                      <AssetLogo asset={row} size={20} />
                      {isCurrent ? (
                        <span className="truncate font-semibold text-ink">{row.name}</span>
                      ) : (
                        <Link
                          href={assetHref(row.assetClass, row.id)}
                          className="truncate font-medium text-ink transition-colors hover:text-[var(--rd-accent)]"
                        >
                          {row.name}
                        </Link>
                      )}
                      <span className="shrink-0 text-[11px] uppercase text-ink-muted">
                        {row.symbol}
                      </span>
                    </span>
                  </td>

                  <td className="tabular whitespace-nowrap px-3.5 py-2.5 text-right font-semibold text-ink">
                    <Money value={row.price} from={row.currency} />
                  </td>

                  <td className="px-3.5 py-2.5 text-right">
                    <ChangeBadge value={row.change24h} size="sm" />
                  </td>

                  <td className="px-3.5 py-2.5 text-right">
                    <ChangeBadge value={row.change7d} size="sm" />
                  </td>

                  {hasMarketCap ? (
                    <td className="tabular whitespace-nowrap px-3.5 py-2.5 text-right text-ink">
                      {typeof row.marketCap === 'number' ? (
                        <Money value={row.marketCap} from={row.currency} compact />
                      ) : (
                        <span className="text-ink-muted">—</span>
                      )}
                    </td>
                  ) : null}

                  {hasVolume ? (
                    <td className="tabular whitespace-nowrap px-3.5 py-2.5 text-right text-ink-secondary">
                      {typeof row.volume24h === 'number' ? (
                        <Money value={row.volume24h} from={row.currency} compact />
                      ) : (
                        <span className="text-ink-muted">—</span>
                      )}
                    </td>
                  ) : null}

                  {hasMarketCap && typeof asset.marketCap === 'number' ? (
                    <td className="tabular px-3.5 py-2.5 text-right font-medium text-ink-muted">
                      {ratio === undefined ? '—' : `×${nombres.fixed(ratio, 2) ?? '—'}`}
                    </td>
                  ) : null}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}
