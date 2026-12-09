'use client'

import { Eye, EyeOff, Loader2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { usePhrase } from '@/components/locale/ContentProvider'
import type { AuthMode } from '@/components/account/auth-mode'
import { Link } from '@/i18n/navigation'
import { authClient } from '@/lib/auth-client'
import { HELP_CENTER_URL } from '@/lib/help-center'
import { PASSWORD_MIN } from '@/lib/password-rules'

/**
 * Formulaire Email + Mot de passe Better Auth — style DropsTab :
 *   - Labels nets posés au-dessus des champs arrondis indépendants.
 *   - Lien « Mot de passe oublié ? » en bleu électrique aligné à droite du label.
 *   - Bouton principal pleine largeur en bleu DropsTab (#3b82f6).
 */
export function PasswordForm({
  mode = 'signin',
  onForgot,
  onSuccess,
  visible = true,
}: {
  mode?: AuthMode
  onForgot: () => void
  onSuccess?: () => void
  visible?: boolean
}) {
  const t = usePhrase()
  const isSignup = mode === 'signup'

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [visiblePassword, setVisiblePassword] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<{
    champ: 'name' | 'email' | 'password'
    texte: string
  } | null>(null)

  const nameRef = useRef<HTMLInputElement>(null)
  const emailRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!visible) return
    const frame = requestAnimationFrame(() => {
      if (isSignup) nameRef.current?.focus()
      else emailRef.current?.focus()
    })
    return () => cancelAnimationFrame(frame)
  }, [visible, isSignup])

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (pending) return
    setError(null)

    const cleanEmail = email.trim().toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError({ champ: 'email', texte: t('Cette adresse ne semble pas valide.') })
      return
    }

    if (isSignup) {
      const cleanName = name.trim()
      if (cleanName.length < 2) {
        setError({
          champ: 'name',
          texte: t('Choisissez un nom ou pseudonyme (2 caractères min.).'),
        })
        return
      }
      if (password.length < PASSWORD_MIN) {
        setError({
          champ: 'password',
          texte: t('Mot de passe trop court : au moins {n} caractères.').replace(
            '{n}',
            String(PASSWORD_MIN),
          ),
        })
        return
      }
    }

    setPending(true)
    try {
      if (isSignup) {
        const res = await authClient.signUp.email({
          name: name.trim(),
          email: cleanEmail,
          password,
        })
        if (res.error) {
          setError({
            champ: 'password',
            texte: mapAuthError(res.error.code, res.error.message, t),
          })
          return
        }
      } else {
        const res = await authClient.signIn.email({
          email: cleanEmail,
          password,
        })
        if (res.error) {
          setError({
            champ: 'password',
            texte: mapAuthError(res.error.code, res.error.message, t),
          })
          return
        }
      }

      onSuccess?.()
      window.location.reload()
    } catch {
      setError({
        champ: 'password',
        texte: t('La connexion a échoué. Réessayez dans un instant.'),
      })
    } finally {
      setPending(false)
    }
  }

  const enErreur = (champ: 'name' | 'email' | 'password') => error?.champ === champ

  const fieldBase =
    'h-11 w-full rounded-lg border bg-surface-muted px-3.5 text-sm text-ink placeholder:text-ink-muted/80 transition-colors focus:bg-surface focus:outline-none'

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      {isSignup ? (
        <div className="space-y-1.5">
          <label htmlFor="auth-name" className="block text-[13px] font-semibold text-ink">
            {t('Nom d’utilisateur')}
          </label>
          <input
            ref={nameRef}
            id="auth-name"
            type="text"
            autoComplete="username"
            maxLength={40}
            value={name}
            onChange={(event) => {
              setName(event.target.value)
              setError(null)
            }}
            aria-invalid={enErreur('name')}
            aria-describedby={enErreur('name') ? 'auth-name-erreur' : undefined}
            placeholder={t('Nom d’utilisateur')}
            className={`${fieldBase} ${
              enErreur('name')
                ? 'border-down focus:border-down'
                : 'border-border-subtle focus:border-[#3b82f6]'
            }`}
          />
          {enErreur('name') && error ? (
            <p id="auth-name-erreur" role="alert" className="text-xs text-down">
              {error.texte}
            </p>
          ) : null}
        </div>
      ) : null}

      <div className="space-y-1.5">
        <label htmlFor="auth-email" className="block text-[13px] font-semibold text-ink">
          {t('Email')}
        </label>
        <input
          ref={emailRef}
          id="auth-email"
          type="email"
          inputMode="email"
          autoComplete="email"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value)
            setError(null)
          }}
          aria-invalid={enErreur('email')}
          aria-describedby={enErreur('email') ? 'auth-email-erreur' : undefined}
          placeholder={t('Email')}
          className={`${fieldBase} ${
            enErreur('email')
              ? 'border-down focus:border-down'
              : 'border-border-subtle focus:border-[#3b82f6]'
          }`}
        />
        {enErreur('email') && error ? (
          <p id="auth-email-erreur" role="alert" className="text-xs text-down">
            {error.texte}
          </p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="auth-password" className="block text-[13px] font-semibold text-ink">
            {t('Mot de passe')}
          </label>
          {!isSignup ? (
            <button
              type="button"
              onClick={onForgot}
              className="text-[13px] font-medium text-[#3b82f6] transition-colors hover:text-[#2563eb] hover:underline"
            >
              {t('Mot de passe oublié ?')}
            </button>
          ) : null}
        </div>

        <div className="relative">
          <input
            id="auth-password"
            type={visiblePassword ? 'text' : 'password'}
            autoComplete={isSignup ? 'new-password' : 'current-password'}
            value={password}
            onChange={(event) => {
              setPassword(event.target.value)
              setError(null)
            }}
            aria-invalid={enErreur('password')}
            aria-describedby={enErreur('password') ? 'auth-password-erreur' : undefined}
            placeholder={t('Mot de passe')}
            className={`${fieldBase} pr-11 ${
              enErreur('password')
                ? 'border-down focus:border-down'
                : 'border-border-subtle focus:border-[#3b82f6]'
            }`}
          />
          <button
            type="button"
            tabIndex={-1}
            onClick={() => setVisiblePassword((prev) => !prev)}
            aria-label={
              visiblePassword ? t('Masquer le mot de passe') : t('Afficher le mot de passe')
            }
            className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center text-ink-muted transition-colors hover:text-ink"
          >
            {visiblePassword ? (
              <EyeOff className="size-4" aria-hidden="true" />
            ) : (
              <Eye className="size-4" aria-hidden="true" />
            )}
          </button>
        </div>

        {isSignup ? (
          <p className="text-xs text-ink-muted">
            {t('Minimum {n} caractères').replace('{n}', String(PASSWORD_MIN))}
          </p>
        ) : null}

        {enErreur('password') && error ? (
          <p id="auth-password-erreur" role="alert" className="text-xs text-down">
            {error.texte}
          </p>
        ) : null}
      </div>

      {isSignup ? (
        <p className="pt-1 text-center text-xs leading-relaxed text-ink-muted">
          {t('En cliquant sur Créer un compte, vous acceptez les')}{' '}
          <Link
            href="/a-propos"
            onClick={onSuccess}
            className="font-medium text-[#3b82f6] hover:underline"
          >
            {t('Conditions d’utilisation')}
          </Link>{' '}
          {t('et la')}{' '}
          <a
            href={HELP_CENTER_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-[#3b82f6] hover:underline"
          >
            {t('Politique de confidentialité')}
          </a>
          .
        </p>
      ) : null}

      <button
        type="submit"
        disabled={
          pending || email.trim() === '' || password === '' || (isSignup && name.trim() === '')
        }
        className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#3b82f6] px-4 text-sm font-semibold text-white shadow-xs transition-colors duration-150 hover:bg-[#2563eb] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3b82f6]/50 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {pending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
        {pending
          ? isSignup
            ? t('Création du compte…')
            : t('Connexion…')
          : isSignup
            ? t('Créer un compte')
            : t('Se connecter')}
      </button>
    </form>
  )
}

function mapAuthError(
  code: string | undefined,
  fallback: string | undefined,
  t: (text: string) => string,
): string {
  switch (code) {
    case 'INVALID_EMAIL_OR_PASSWORD':
    case 'INVALID_CREDENTIALS':
      return t('Adresse e-mail ou mot de passe incorrect.')
    case 'USER_ALREADY_EXISTS':
    case 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL':
      return t('Un compte existe déjà avec cette adresse e-mail.')
    case 'PASSWORD_TOO_SHORT':
      return t('Mot de passe trop court : au moins {n} caractères.').replace(
        '{n}',
        String(PASSWORD_MIN),
      )
    case 'TOO_MANY_REQUESTS':
      return t('Trop de tentatives. Réessayez dans quelques minutes.')
    default:
      return fallback || t('La connexion a échoué. Réessayez.')
  }
}
