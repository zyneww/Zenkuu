/**
 * Fournisseurs OAuth configurés côté serveur pour Better Auth.
 *
 * Seuls les identifiants publics des fournisseurs actifs sont exposés au client
 * (jamais les secrets).
 */
export const PROVIDER_IDS = ['google', 'github'] as const

export type ProviderId = (typeof PROVIDER_IDS)[number]

export function isProviderConfigured(id: ProviderId): boolean {
  if (id === 'google') {
    return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET)
  }
  return Boolean(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET)
}

export const CONFIGURED_PROVIDERS: readonly string[] = PROVIDER_IDS.filter(isProviderConfigured)
