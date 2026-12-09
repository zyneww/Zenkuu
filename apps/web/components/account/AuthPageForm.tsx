'use client'

import { useState } from 'react'

import type { AuthMode } from '@/components/account/auth-mode'
import { LoginForm } from '@/components/account/LoginForm'
import { PasswordForm } from '@/components/account/PasswordForm'
import { usePhrase } from '@/components/locale/ContentProvider'

/**
 * Formulaire client complet des pages `/connexion` et `/inscription`.
 * Bascule proprement entre Email+Mot de passe et Code par e-mail (OTP).
 */
export function AuthPageForm({ mode }: { mode: AuthMode }) {
  const t = usePhrase()
  const [method, setMethod] = useState<'password' | 'code'>('password')

  return (
    <div className="space-y-4">
      <div
        role="tablist"
        aria-label={t('Méthodes de connexion')}
        className="flex items-center gap-4 border-b border-border-subtle"
      >
        <button
          type="button"
          role="tab"
          aria-selected={method === 'password'}
          onClick={() => setMethod('password')}
          className={`-mb-px border-b-2 pb-2.5 pt-1.5 text-sm font-semibold transition-colors ${
            method === 'password'
              ? 'border-ink text-ink'
              : 'border-transparent text-ink-muted hover:text-ink'
          }`}
        >
          {t('Mot de passe')}
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={method === 'code'}
          onClick={() => setMethod('code')}
          className={`-mb-px border-b-2 pb-2.5 pt-1.5 text-sm font-semibold transition-colors ${
            method === 'code'
              ? 'border-ink text-ink'
              : 'border-transparent text-ink-muted hover:text-ink'
          }`}
        >
          {t('Code par e-mail')}
        </button>
      </div>

      {method === 'password' ? (
        <PasswordForm mode={mode} onForgot={() => setMethod('code')} />
      ) : (
        <LoginForm density="panel" hideHeading />
      )}
    </div>
  )
}
