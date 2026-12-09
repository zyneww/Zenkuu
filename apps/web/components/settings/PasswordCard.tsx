'use client'

import { Eye, EyeOff, Loader2 } from 'lucide-react'
import { useState } from 'react'

import { usePhrase } from '@/components/locale/ContentProvider'
import { Button } from '@/components/ui/button'
import { authClient } from '@/lib/auth-client'
import { PASSWORD_MIN } from '@/lib/password-rules'

/**
 * Changement de mot de passe via Better Auth (`authClient.changePassword`).
 */
export function PasswordCard() {
  const t = usePhrase()
  const [open, setOpen] = useState(false)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [show, setShow] = useState(false)
  const [pending, setPending] = useState(false)
  const [feedback, setFeedback] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null)

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (pending) return
    setPending(true)
    setFeedback(null)

    try {
      const res = await authClient.changePassword({
        currentPassword,
        newPassword,
        revokeOtherSessions: true,
      })

      if (res.error) {
        setFeedback({
          tone: 'error',
          text: res.error.message || t('Mot de passe actuel incorrect ou nouveau mot de passe invalide.'),
        })
        return
      }

      setOpen(false)
      setCurrentPassword('')
      setNewPassword('')
      setFeedback({ tone: 'ok', text: t('Mot de passe mis à jour. Les autres sessions ont été fermées.') })
    } catch {
      setFeedback({ tone: 'error', text: t('L’enregistrement a échoué. Réessayez.') })
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="rounded-card border border-border-subtle bg-surface p-4">
      <h3 className="text-sm font-semibold text-ink">{t('Mot de passe')}</h3>
      <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-ink-muted">
        {t('Modifiez votre mot de passe à tout moment. Les sessions ouvertes sur d’autres appareils seront fermées.')}
      </p>

      {open ? (
        <form onSubmit={submit} className="mt-4 max-w-sm space-y-3" noValidate>
          <input
            type={show ? 'text' : 'password'}
            autoComplete="current-password"
            value={currentPassword}
            onChange={(event) => {
              setCurrentPassword(event.target.value)
              setFeedback(null)
            }}
            placeholder={t('Mot de passe actuel')}
            aria-label={t('Mot de passe actuel')}
            className="h-10 w-full rounded-control border border-border-subtle bg-surface-muted px-3 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:outline-none"
          />

          <div className="relative">
            <input
              type={show ? 'text' : 'password'}
              autoComplete="new-password"
              value={newPassword}
              onChange={(event) => {
                setNewPassword(event.target.value)
                setFeedback(null)
              }}
              aria-label={t('Nouveau mot de passe')}
              placeholder={t('Nouveau mot de passe ({n}+ caractères)').replace(
                '{n}',
                String(PASSWORD_MIN),
              )}
              className="h-10 w-full rounded-control border border-border-subtle bg-surface-muted pl-3 pr-10 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:outline-none"
            />
            <button
              type="button"
              tabIndex={-1}
              onClick={() => setShow((prev) => !prev)}
              aria-label={show ? t('Masquer le mot de passe') : t('Afficher le mot de passe')}
              className="absolute right-0 top-0 flex h-10 w-10 items-center justify-center text-ink-muted hover:text-ink"
            >
              {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              type="submit"
              disabled={pending || currentPassword === '' || newPassword.length < PASSWORD_MIN}
            >
              {pending ? <Loader2 className="animate-spin" /> : null}
              {pending ? t('Enregistrement…') : t('Enregistrer')}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setOpen(false)
                setCurrentPassword('')
                setNewPassword('')
                setFeedback(null)
              }}
            >
              {t('Annuler')}
            </Button>
          </div>
        </form>
      ) : (
        <div className="mt-4">
          <Button variant="outline" onClick={() => setOpen(true)}>
            {t('Changer le mot de passe')}
          </Button>
        </div>
      )}

      {feedback ? (
        <p
          role="status"
          className={`mt-3 text-xs ${feedback.tone === 'ok' ? 'text-up' : 'text-down'}`}
        >
          {feedback.text}
        </p>
      ) : null}
    </div>
  )
}
