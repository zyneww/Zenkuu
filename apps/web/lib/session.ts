import { cache } from 'react'
import { headers } from 'next/headers'

import { DB_ENABLED } from '@zenkuu/db'

import { getAuth } from '@/lib/auth'
import { ensureVisitorId, readVisitorId } from '@/lib/visitor'

export { IDENTITY_COOKIE, decodeIdentity, encodeIdentity, initialOf } from '@/lib/identity-cookie'

export const SESSION_COOKIE = 'zk_sid'
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 60

/**
 * La création et la connexion par mot de passe ne dépendent que de la base Turso.
 * Resend (`MAILER_ENABLED`) ajoute en plus la connexion par code OTP et la
 * réinitialisation de mot de passe par courriel.
 */
export const ACCOUNTS_ENABLED = DB_ENABLED

export interface ActiveAccount {
  id: string
  email: string
  handle: string
  name: string
  image: string | null
  emailVerified: boolean
  /** Compatibilité descendante pour les appelants existants. */
  passwordHash?: string | null
}

/**
 * Compte connecté via Better Auth, mémorisé par requête (`React.cache`).
 *
 * ⚠️ Ne JAMAIS appeler depuis `app/[locale]/layout.tsx` afin de préserver l'ISR
 * sur toutes les pages publiques. Réservé aux Server Actions et routes utilisateur.
 */
export const currentAccount = cache(async (): Promise<ActiveAccount | null> => {
  const auth = getAuth()
  if (!auth) return null

  try {
    const res = await auth.api.getSession({ headers: await headers() })
    if (!res?.user) return null

    const u = res.user
    return {
      id: u.id,
      email: u.email,
      handle: u.name || u.email.split('@')[0] || 'zenkuu',
      name: u.name || u.email.split('@')[0] || 'zenkuu',
      image: u.image ?? null,
      emailVerified: Boolean(u.emailVerified),
    }
  } catch {
    return null
  }
})

/** Clé de rangement des données en LECTURE : compte Better Auth ou cookie anonyme `zk_vid`. */
export async function ownerId(): Promise<string | null> {
  const account = await currentAccount()
  if (account) return account.id
  return readVisitorId()
}

/** Clé de rangement des données en ÉCRITURE : crée `zk_vid` si le visiteur est anonyme. */
export async function ensureOwnerId(): Promise<string> {
  const account = await currentAccount()
  if (account) return account.id
  return ensureVisitorId()
}
