import { NextResponse, type NextRequest } from 'next/server'

import { guard } from '@/lib/rate-limit'
import { getWatchlistEntries } from '@/lib/watchlist-actions'

/**
 * Liste de suivi du visiteur ou du compte connecté.
 * Une seule requête DB (les `ids` crypto sont dérivés directement de `entries`).
 */
export async function GET(request: NextRequest) {
  const blocked = guard(request, 'suivi', 90)
  if (blocked) return blocked

  const liste = await getWatchlistEntries()
  const ids = liste.entries
    .filter((entry) => entry.assetClass === 'crypto')
    .map((entry) => entry.assetId)

  return NextResponse.json(
    { available: liste.available, ids, entries: liste.entries },
    {
      headers: { 'Cache-Control': 'private, no-store' },
    },
  )
}
