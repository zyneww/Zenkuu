'use client'

import { Loader2 } from 'lucide-react'
import { useState } from 'react'

import type { AuthMode } from '@/components/account/auth-mode'
import { GoogleLogo } from '@/components/account/social-logos'
import { usePhrase } from '@/components/locale/ContentProvider'
import { authClient } from '@/lib/auth-client'

function GitHubLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.71.08-.71 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.08 11.08 0 0 1 5.79 0c2.21-1.49 3.18-1.18 3.18-1.18.63 1.59.23 2.76.11 3.05.74.8 1.19 1.83 1.19 3.09 0 4.42-2.69 5.39-5.26 5.68.41.36.78 1.07.78 2.16 0 1.56-.01 2.82-.01 3.2 0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
    </svg>
  )
}

const PROVIDERS = [
  { id: 'google', label: 'Google', Logo: GoogleLogo },
  { id: 'github', label: 'GitHub', Logo: GitHubLogo },
] as const

/**
 * Boutons de connexion OAuth Better Auth (Google, GitHub) — style DropsTab bordé pleine largeur.
 */
export function SocialButtons({
  configured,
  layout = 'stack',
}: {
  mode?: AuthMode
  configured: readonly string[]
  layout?: 'stack' | 'row'
}) {
  const t = usePhrase()
  const [loadingId, setLoadingId] = useState<string | null>(null)
  const activeProviders = PROVIDERS.filter((p) => configured.includes(p.id))

  if (activeProviders.length === 0) return null

  const row = layout === 'row'

  async function handleSocial(provider: 'google' | 'github') {
    setLoadingId(provider)
    try {
      await authClient.signIn.social({
        provider,
        callbackURL: window.location.pathname || '/',
      })
    } finally {
      setLoadingId(null)
    }
  }

  return (
    <div className={row ? 'flex gap-2.5' : 'space-y-2.5'}>
      {activeProviders.map(({ id, label, Logo }) => {
        const sentence = `${t('Continuer avec')} ${label}`
        const isLoading = loadingId === id
        return (
          <button
            key={id}
            type="button"
            disabled={loadingId !== null}
            onClick={() => void handleSocial(id)}
            className={`flex h-11 items-center justify-center gap-2.5 rounded-lg border border-border-subtle bg-transparent px-4 text-sm font-semibold text-ink transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3b82f6]/40 disabled:cursor-not-allowed disabled:opacity-50 ${
              row ? 'flex-1' : 'w-full'
            }`}
            title={sentence}
            aria-label={sentence}
          >
            {isLoading ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <Logo className="size-4.5 shrink-0" />
            )}
            {row ? null : <span>{sentence}</span>}
          </button>
        )
      })}
    </div>
  )
}
