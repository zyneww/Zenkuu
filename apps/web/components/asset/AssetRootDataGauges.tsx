import type { AssetClass, AssetDetail, AssetProfile } from '@zenkuu/data'

import { computeAssetGauges } from '@/components/asset/rootdata-gauges'
import { getPhrase } from '@/lib/content'

export { computeAssetGauges } from '@/components/asset/rootdata-gauges'

/**
 * Bandeau d'indices de performance style RootData (au-dessus du graphique principal).
 * Barres segmentées rouge → ambre → vert + jauge semi-circulaire, 100 % données réelles.
 */
export async function AssetRootDataGauges({
  asset,
  assetClass,
  profile,
}: {
  asset: AssetDetail
  assetClass: AssetClass
  profile: AssetProfile | null
}) {
  const t = await getPhrase()
  const { bars, arc } = computeAssetGauges(asset, assetClass, profile)

  if (bars.length === 0 && !arc) return null

  return (
    <section
      aria-label={t('Performances')}
      className="grid gap-5 py-1 sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]"
    >
      {bars.map((bar) => (
        <div key={bar.id} className="flex min-w-0 flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-xs font-medium text-ink-muted">{t(bar.label)}</span>
          </div>

          <div className="flex items-baseline gap-2">
            <span className="tabular text-xl font-bold leading-none text-ink">
              {bar.displayValue}
            </span>
            {bar.deltaLabel ? (
              <span
                className={`tabular text-xs font-semibold ${
                  bar.deltaPositive ? 'text-up' : 'text-down'
                }`}
              >
                {bar.deltaPositive ? '▲' : '▼'} {bar.deltaLabel}
              </span>
            ) : null}
          </div>

          <div className="space-y-1">
            <div className="relative h-2 w-full overflow-hidden rounded-full bg-surface-muted">
              <div
                className="h-full w-full rounded-full"
                style={{
                  background:
                    'linear-gradient(90deg, var(--color-down) 0%, var(--rd-accent) 48%, var(--color-up) 100%)',
                }}
              />
              <span
                aria-hidden="true"
                className="absolute top-1/2 h-3 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-canvas bg-ink shadow"
                style={{ left: `${bar.score}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-[11px] text-ink-muted">
              <span>{bar.scaleLabels[0]}</span>
              <span>{bar.scaleLabels[1]}</span>
              <span>{bar.scaleLabels[2]}</span>
            </div>
          </div>

          <p className="truncate text-[11px] text-ink-muted">{bar.caption}</p>
        </div>
      ))}

      {arc ? (
        <div className="flex items-center justify-center border-t border-border-subtle pt-3 sm:col-span-2 xl:col-span-1 xl:border-l xl:border-t-0 xl:pl-4 xl:pt-0">
          <div className="flex flex-col items-center gap-1">
            <div className="relative h-14 w-24">
              <svg viewBox="0 0 100 58" className="h-full w-full overflow-visible" aria-hidden="true">
                <defs>
                  <linearGradient id={`rd-arc-${asset.id}`} x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="var(--color-down)" />
                    <stop offset="50%" stopColor="var(--rd-accent)" />
                    <stop offset="100%" stopColor="var(--color-up)" />
                  </linearGradient>
                </defs>
                <path
                  d="M 10 50 A 40 40 0 0 1 90 50"
                  fill="none"
                  stroke="var(--color-surface-muted)"
                  strokeWidth="8"
                  strokeLinecap="round"
                />
                <path
                  d="M 10 50 A 40 40 0 0 1 90 50"
                  fill="none"
                  stroke={`url(#rd-arc-${asset.id})`}
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray="125.66"
                  strokeDashoffset={125.66 * (1 - arc.score / 100)}
                />
              </svg>
              <div className="absolute inset-x-0 bottom-0 flex flex-col items-center">
                <span className="tabular text-base font-bold leading-none text-ink">
                  {arc.grade}
                </span>
                <span className="text-[11px] font-semibold text-up">{t(arc.label)}</span>
              </div>
            </div>
            <span className="tabular text-[11px] text-ink-muted">{arc.caption}</span>
          </div>
        </div>
      ) : null}
    </section>
  )
}
