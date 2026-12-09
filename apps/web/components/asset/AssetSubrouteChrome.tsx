'use client'

import { useSelectedLayoutSegment } from 'next/navigation'

/**
 * Affiche le bandeau d'identité compact + onglets uniquement sur les sous-routes
 * (`/metriques`, `/historique`, `/halving`).
 *
 * Sur la fiche principale (`segment === null`), la mise en page CoinGecko 3 colonnes
 * démarre directement en haut avec l'identité dans la colonne gauche et les onglets
 * en tête de la colonne centrale.
 */
export function AssetSubrouteChrome({ children }: { children: React.ReactNode }) {
  const segment = useSelectedLayoutSegment()
  if (segment === null) return null
  return <>{children}</>
}
