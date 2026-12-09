import type { AssetClass } from '@zenkuu/data'
import { getAsset } from '@zenkuu/data'
import { DB_ENABLED } from '@zenkuu/db'

import { AssetBreadcrumb } from '@/components/asset/AssetBreadcrumb'
import { AssetHeadline, AssetTopBar } from '@/components/asset/AssetPageHeader'
import { AssetSubrouteChrome } from '@/components/asset/AssetSubrouteChrome'
import { AssetTabs } from '@/components/asset/AssetTabs'
import { FollowAssetButton } from '@/components/watchlist/FollowAssetButton'
import { assetPath } from '@/lib/asset-routes'
import { getContent } from '@/lib/content'

/**
 * Enveloppe partagée par les 6 classes d'actifs et leurs sous-routes.
 *
 * - Pose `data-asset-page` pour appliquer les jetons RootData (clair & sombre).
 * - Ne lit JAMAIS `cookies()` côté serveur : l'état de suivi est hydraté côté client
 *   dans `FollowAssetButton`, préservant l'ISR (`revalidate = 180`) sur tout le site.
 * - Sur la fiche principale (`segment === null`), laisse `AssetPageView` ouvrir
 *   directement sur la grille 3 colonnes CoinGecko ; sur les sous-routes
 *   (`/metriques`, `/historique`, `/halving`), affiche le bandeau compact + onglets.
 */
export async function AssetShell({
  assetClass,
  id,
  children,
}: {
  assetClass: AssetClass
  id: string
  children: React.ReactNode
}) {
  const asset = await getAsset(id, assetClass, 'eur')
  if (!asset.ok) return <>{children}</>

  const data = asset.data
  const fr = await getContent()

  return (
    <div data-asset-page="" className="min-h-[60vh]">
      <AssetSubrouteChrome>
        <div data-asset-shell-head>
          <div className="pb-3 pt-2">
            <AssetBreadcrumb assetClass={assetClass} id={data.id} name={data.name} />
          </div>

          <div className="mb-4 border-b border-border-subtle pb-4">
            <AssetHeadline
              asset={data}
              assetClass={assetClass}
              rankLabel={fr.asset.stats.rank}
              watchAction={
                <AssetTopBar
                  {...(asset.source ? { sourceUrl: asset.source.attributionUrl } : {})}
                  watchAction={
                    <FollowAssetButton
                      assetClass={assetClass}
                      assetId={data.id}
                      label={data.name}
                      {...(data.symbol ? { symbol: data.symbol } : {})}
                      path={assetPath(assetClass, data.id)}
                      available={DB_ENABLED}
                    />
                  }
                />
              }
            />
          </div>

          <AssetTabs assetClass={assetClass} id={data.id} />
        </div>
      </AssetSubrouteChrome>

      {children}
    </div>
  )
}
