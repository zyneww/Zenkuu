'use client'

import { Loader2, Star } from 'lucide-react'
import { useEffect, useState, useTransition } from 'react'

import { usePhrase } from '@/components/locale/ContentProvider'
import { Button } from '@/components/ui/button'
import { WATCHLIST_ASSET_LIMIT } from '@/lib/limits'
import { notifierErreur, notifierSucces } from '@/lib/notify'
import { toggleWatchlist } from '@/lib/watchlist-actions'

type WatchlistEntryKey = string

let cachedKeys: Set<WatchlistEntryKey> | null = null
let inflight: Promise<Set<WatchlistEntryKey>> | null = null

async function loadWatchlistKeys(): Promise<Set<WatchlistEntryKey>> {
  if (cachedKeys !== null) return cachedKeys
  if (!inflight) {
    inflight = fetch('/api/suivi', { credentials: 'same-origin' })
      .then((res) => (res.ok ? res.json() : { entries: [] }))
      .then((payload: { entries?: { assetClass: string; assetId: string }[] }) => {
        const set = new Set<WatchlistEntryKey>(
          (payload.entries ?? []).map((item) => `${item.assetClass}:${item.assetId}`),
        )
        cachedKeys = set
        return set
      })
      .catch(() => new Set<WatchlistEntryKey>())
      .finally(() => {
        inflight = null
      })
  }
  return inflight
}

export function FollowAssetButton({
  assetClass,
  assetId,
  label,
  symbol,
  path,
  initialFollowing,
  available,
  fullWidth = false,
}: {
  assetClass: string
  assetId: string
  label: string
  symbol?: string
  path: string
  /** Optionnel : si omis, l'état est hydraté côté client via `/api/suivi` sans casser l'ISR. */
  initialFollowing?: boolean
  available: boolean
  /** Bouton pleine largeur style CoinGecko dans la colonne gauche. */
  fullWidth?: boolean
}) {
  const t = usePhrase()
  const key = `${assetClass}:${assetId}`
  const [following, setFollowing] = useState(initialFollowing ?? false)
  const [pending, startTransition] = useTransition()

  useEffect(() => {
    if (!available || initialFollowing !== undefined) return
    let active = true
    void loadWatchlistKeys().then((keys) => {
      if (active) setFollowing(keys.has(key))
    })
    return () => {
      active = false
    }
  }, [available, initialFollowing, key])

  if (!available) {
    return (
      <Button
        size="sm"
        variant="outline"
        disabled
        className={fullWidth ? 'w-full justify-center' : 'shrink-0'}
      >
        <Star className="size-4" aria-hidden="true" />
        {t('Suivi indisponible')}
      </Button>
    )
  }

  function onClick() {
    const precedent = following
    setFollowing(!precedent)

    startTransition(async () => {
      const resultat = await toggleWatchlist({
        assetClass,
        assetId,
        label,
        ...(symbol ? { symbol } : {}),
        path,
      })

      if (!resultat.ok) {
        setFollowing(precedent)

        if (resultat.reason === 'limit-reached') {
          notifierErreur(
            t('Liste de suivi limitée à {n} actifs.').replace(
              '{n}',
              String(WATCHLIST_ASSET_LIMIT),
            ),
            { description: t('Retirez un actif pour en suivre un autre.') },
          )
          return
        }

        if (resultat.reason === 'db-disabled') {
          notifierErreur(t('Le suivi n’est pas disponible sur cette instance.'))
          return
        }

        notifierErreur(t('Le suivi n’a pas pu être enregistré.'), {
          description: t('Réessayez dans un instant.'),
        })
        return
      }

      setFollowing(resultat.following)
      if (cachedKeys) {
        if (resultat.following) cachedKeys.add(key)
        else cachedKeys.delete(key)
      }
      notifierSucces(
        resultat.following
          ? t('{nom} ajouté à votre liste de suivi.').replace('{nom}', label)
          : t('{nom} retiré de votre liste de suivi.').replace('{nom}', label),
      )
    })
  }

  return (
    <Button
      size="sm"
      variant={following ? 'default' : 'outline'}
      onClick={onClick}
      disabled={pending}
      aria-pressed={following}
      className={fullWidth ? 'h-10 w-full justify-center gap-2 rounded-control font-semibold' : 'shrink-0'}
    >
      {pending ? (
        <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
      ) : (
        <Star className={`size-4 ${following ? 'fill-current' : ''}`} aria-hidden="true" />
      )}
      {following ? t('Actif suivi') : t('Suivre l’actif')}
    </Button>
  )
}
