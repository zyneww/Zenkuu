'use client'

import { Mail, X } from 'lucide-react'
import { useState } from 'react'

import type { AuthMode } from '@/components/account/auth-mode'
import { LoginForm } from '@/components/account/LoginForm'
import { PasswordForm } from '@/components/account/PasswordForm'
import { SocialButtons } from '@/components/account/SocialButtons'
import { usePhrase } from '@/components/locale/ContentProvider'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'
import { useRestitutionDuFocus } from '@/components/ui/focus-restitution'

/**
 * Fenêtre d'authentification Better Auth — habillage fidèle aux modales DropsTab :
 *   - En-tête : titre fort à gauche (« Connexion » / « Créer un compte ») + bouton circulaire × à droite.
 *   - Formulaire épuré avec labels au-dessus des champs et bouton principal bleu DropsTab (#3b82f6).
 *   - Séparateur « — Ou — », boutons sociaux bordés pleine largeur + option code e-mail OTP.
 *   - Bascule directe entre Connexion et Création de compte en pied de modale.
 */
export function AuthDialog({
  open,
  mode,
  onClose,
  socialProviders,
}: {
  open: boolean
  mode: AuthMode
  onClose: () => void
  socialProviders: readonly string[]
}) {
  const t = usePhrase()
  const [activeMode, setActiveMode] = useState<AuthMode>(mode)
  const [ecran, setEcran] = useState<'password' | 'code'>('password')
  const [lastPropMode, setLastPropMode] = useState<AuthMode>(mode)

  if (lastPropMode !== mode) {
    setLastPropMode(mode)
    setActiveMode(mode)
    setEcran('password')
  }

  const restitution = useRestitutionDuFocus()
  const isSignup = activeMode === 'signup'

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose()
      }}
    >
      <DialogContent
        key={open ? 'ouverte' : 'fermée'}
        showCloseButton={false}
        {...restitution}
        className="max-h-[92vh] max-w-[420px] gap-0 overflow-y-auto rounded-2xl border border-border-subtle bg-overlay p-6 shadow-overlay sm:max-w-[420px] sm:p-7"
      >
        {/* ── En-tête DropsTab : titre à gauche + bouton circulaire × à droite */}
        <div className="mb-5 flex items-center justify-between gap-3">
          <DialogTitle className="text-[22px] font-bold leading-tight tracking-tight text-ink">
            {ecran === 'code'
              ? t('Connexion par code')
              : isSignup
                ? t('Créer un compte')
                : t('Connexion')}
          </DialogTitle>

          <DialogClose asChild>
            <button
              type="button"
              aria-label={t('Fermer')}
              className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-surface-muted text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3b82f6]/50"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </DialogClose>
        </div>

        <DialogDescription className="sr-only">
          {ecran === 'code'
            ? t('Entrez votre adresse : un code à usage unique vous sera envoyé.')
            : isSignup
              ? t('Créez votre compte ZENKUU pour synchroniser votre liste de suivi.')
              : t('Entrez vos identifiants pour accéder à votre compte ZENKUU.')}
        </DialogDescription>

        {/* ── Formulaire principal ──────────────────────────────────────── */}
        <div>
          {ecran === 'password' ? (
            <PasswordForm
              mode={activeMode}
              visible={open}
              onForgot={() => setEcran('code')}
              onSuccess={onClose}
            />
          ) : (
            <div className="space-y-4">
              <LoginForm visible={open} density="overlay" hideHeading />
              <button
                type="button"
                onClick={() => setEcran('password')}
                className="w-full text-center text-[13px] font-medium text-[#3b82f6] transition-opacity hover:underline"
              >
                {t('Revenir au mot de passe')}
              </button>
            </div>
          )}
        </div>

        {/* ── Séparateur « — Ou — » + méthodes alternatives ─────────────── */}
        {ecran === 'password' ? (
          <>
            <div className="my-5 flex items-center gap-3 text-xs font-medium text-ink-muted">
              <span className="h-px flex-1 bg-border-subtle" aria-hidden="true" />
              <span>{t('Ou')}</span>
              <span className="h-px flex-1 bg-border-subtle" aria-hidden="true" />
            </div>

            <div className="space-y-2.5">
              <SocialButtons mode={activeMode} configured={socialProviders} />

              <button
                type="button"
                onClick={() => setEcran('code')}
                className="flex h-11 w-full items-center justify-center gap-2.5 rounded-lg border border-border-subtle bg-transparent px-4 text-sm font-semibold text-ink transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3b82f6]/40"
              >
                <Mail className="size-4 shrink-0 text-ink-secondary" aria-hidden="true" />
                <span>{t('Continuer par code e-mail')}</span>
              </button>
            </div>
          </>
        ) : null}

        {/* ── Pied DropsTab : bascule directe Connexion ↔ Création ──────── */}
        <div className="mt-6 text-center text-[13px] leading-snug">
          <p className="font-medium text-ink">
            {isSignup
              ? t('Vous avez déjà un compte ?')
              : t('Vous n’avez pas encore de compte ?')}
          </p>
          <button
            type="button"
            onClick={() => {
              setActiveMode(isSignup ? 'signin' : 'signup')
              setEcran('password')
            }}
            className="mt-1 inline-block font-semibold text-[#3b82f6] transition-colors hover:text-[#2563eb] hover:underline"
          >
            {isSignup ? t('Se connecter maintenant') : t('Créer maintenant')}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
