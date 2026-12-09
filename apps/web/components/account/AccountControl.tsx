'use client'

import {
  Check,
  Copy,
  LayoutGrid,
  ListFilter,
  Loader2,
  LogOut,
  Settings,
  Shield,
  Trash2,
  UserRound,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { Avatar } from '@heroui/react'

import type { AuthMode } from '@/components/account/auth-mode'
import { usePhrase } from '@/components/locale/ContentProvider'
import { useHoverDismiss } from '@/components/nav/useHoverDismiss'
import { usePresence } from '@/components/nav/usePresence'
import { DisplaySettings } from '@/components/settings/DisplaySettings'
import { Button } from '@/components/ui/button'
import { IconButton } from '@/components/ui/IconButton'
import { Input } from '@/components/ui/input'
import { Link, type AppHref } from '@/i18n/navigation'
import { authClient, useSession } from '@/lib/auth-client'
import { initialOf } from '@/lib/identity-cookie'

export interface AccountSummary {
  handle: string
  email: string
}

/**
 * Contrôle de compte & réglages d'en-tête — style TradingView (Photo 1) + Better Auth.
 *
 * - Déconnecté : icône profil (réglages d'affichage + connexion) + bouton CTA contrasté
 *   « Commencez » (forme géométrique TradingView) ouvrant l'inscription.
 * - Connecté : avatar circulaire à initiale + menu complet (tableau de bord, écrans,
 *   réglages d'affichage, sécurité des sessions, déconnexion, suppression).
 */
export function AccountControl({
  available,
  onOpenAuth,
}: {
  available: boolean
  onOpenAuth: (mode: AuthMode) => void
}) {
  const t = usePhrase()
  const { data: sessionData, isPending } = useSession()
  const [menuOpen, setMenuOpen] = useState(false)

  const rootRef = useRef<HTMLDivElement>(null)
  const { state, mounted, onTransitionEnd } = usePresence(menuOpen)
  const hoverDismiss = useHoverDismiss(() => setMenuOpen(false), menuOpen)

  useEffect(() => {
    if (!menuOpen) return

    function onPointerDown(event: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setMenuOpen(false)
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setMenuOpen(false)
    }

    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [menuOpen])

  if (isPending) {
    return <span className="h-9 w-28 shrink-0" aria-hidden="true" />
  }

  const account: AccountSummary | null = sessionData?.user
    ? {
        handle: sessionData.user.name || sessionData.user.email.split('@')[0] || 'zenkuu',
        email: sessionData.user.email,
      }
    : null

  const close = () => setMenuOpen(false)
  const toggle = () => setMenuOpen((value) => !value)

  const trigger = account ? (
    <Button
      size="sm"
      variant={menuOpen ? 'default' : 'outline'}
      onClick={toggle}
      aria-expanded={menuOpen}
      aria-haspopup="menu"
      aria-label={`Compte de ${account.handle}`}
      className="size-9 shrink-0 rounded-full p-0 text-xs font-semibold uppercase"
    >
      {initialOf(account.handle)}
    </Button>
  ) : available ? (
    <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
      {/* Bouton secondaire tactile façon CoinGecko : Log In */}
      <button
        type="button"
        onClick={() => onOpenAuth('signin')}
        className="inline-flex h-8 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-surface px-2.5 text-xs font-semibold text-ink shadow-[0_2px_0_0_var(--color-border-subtle)] transition-all hover:bg-surface-hover active:translate-y-px active:shadow-none sm:h-9 sm:px-3.5 sm:text-[13px]"
      >
        Log In
      </button>

      {/* Bouton principal tactile façon CoinGecko avec l'accent Zenkuu : Sign Up */}
      <button
        type="button"
        onClick={() => onOpenAuth('signup')}
        className="inline-flex h-8 shrink-0 items-center justify-center rounded-lg border border-brand-strong/40 bg-brand px-2.5 text-xs font-semibold text-on-brand shadow-[0_2px_0_0_rgba(0,0,0,0.28)] transition-all hover:brightness-105 active:translate-y-px active:shadow-none sm:h-9 sm:px-4 sm:text-[13px]"
      >
        Sign Up
      </button>
    </div>
  ) : null

  return (
    <div ref={rootRef} className="relative" {...hoverDismiss}>
      {trigger}

      {mounted ? (
        <div
          role="menu"
          aria-label={account ? t('Compte') : t('Connexion et réglages')}
          data-state={state}
          onTransitionEnd={onTransitionEnd}
          className="menu-panel scrollbar-none absolute right-0 top-full z-50 mt-2 max-h-[calc(100vh-5rem)] w-72 overflow-y-auto rounded-card border border-border-subtle bg-overlay shadow-overlay"
        >
          {account ? (
            <>
              <AccountHeader account={account} />

              <div className="border-t border-border-subtle p-1.5">
                <MenuLink
                  href="/tableau-de-bord"
                  icon={<LayoutGrid className="h-4 w-4" />}
                  onNavigate={close}
                >
                  {t('Vue d’ensemble')}
                </MenuLink>
                <MenuLink
                  href="/screener"
                  icon={<ListFilter className="h-4 w-4" />}
                  onNavigate={close}
                >
                  {t('Écrans enregistrés')}
                </MenuLink>
                <MenuLink
                  href="/parametres"
                  icon={<Settings className="h-4 w-4" />}
                  onNavigate={close}
                >
                  {t('Paramètres du compte')}
                </MenuLink>
              </div>
            </>
          ) : available ? (
            <div className="flex gap-2 p-3">
              <Button
                size="sm"
                variant="default"
                className="flex-1"
                onClick={() => {
                  close()
                  onOpenAuth('signin')
                }}
              >
                {t('Se connecter')}
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="flex-1"
                onClick={() => {
                  close()
                  onOpenAuth('signup')
                }}
              >
                {t('S’inscrire')}
              </Button>
            </div>
          ) : null}

          <div className={account || available ? 'border-t border-border-subtle' : ''}>
            <DisplaySettings onNavigate={close} />
          </div>

          {account ? (
            <div className="border-t border-border-subtle p-1.5">
              <SecurityRow onDone={close} />
              <SignOutRow />
              <DangerRow />
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

function AccountHeader({ account }: { account: AccountSummary }) {
  const t = usePhrase()
  const [editing, setEditing] = useState(false)
  const [handle, setHandle] = useState(account.handle)
  const [copied, setCopied] = useState(false)
  const [pending, setPending] = useState(false)

  async function save(event: React.FormEvent) {
    event.preventDefault()
    const next = handle.trim()
    if (next === '' || next === account.handle) {
      setEditing(false)
      setHandle(account.handle)
      return
    }
    setPending(true)
    try {
      await authClient.updateUser({ name: next })
      setEditing(false)
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="flex items-start gap-3 p-3">
      <Avatar className="size-10 shrink-0">
        <Avatar.Fallback className="bg-surface-muted text-xs font-semibold uppercase text-ink">
          {initialOf(account.handle)}
        </Avatar.Fallback>
      </Avatar>

      <div className="min-w-0 flex-1">
        {editing ? (
          <form onSubmit={save} className="flex items-center gap-1">
            <Input
              size="sm"
              autoFocus
              value={handle}
              maxLength={40}
              onChange={(event) => setHandle(event.target.value)}
              onBlur={save}
              aria-label={t('Pseudonyme')}
              className="w-full min-w-0"
            />
            <IconButton
              type="submit"
              size="icon-xs"
              variant="ghost"
              disabled={pending}
              label={t('Enregistrer le pseudonyme')}
              icon={Check}
              className="shrink-0"
            />
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setEditing(true)}
            title={t('Modifier le pseudonyme')}
            className="block max-w-full truncate text-left text-sm font-semibold text-ink hover:opacity-80"
          >
            {account.handle}
          </button>
        )}

        <div className="mt-0.5 flex items-center gap-1">
          <span className="min-w-0 flex-1 truncate text-micro text-ink-muted">{account.email}</span>
          <IconButton
            size="icon-xs"
            variant="ghost"
            label={t('Copier l’adresse')}
            icon={copied ? Check : Copy}
            onClick={() => {
              void navigator.clipboard?.writeText(account.email)
              setCopied(true)
              window.setTimeout(() => setCopied(false), 1500)
            }}
            className="shrink-0"
          />
        </div>

        <p className="mt-1.5 inline-flex items-center gap-1 rounded-pill border border-border-subtle px-1.5 py-0.5 text-micro font-medium text-ink-muted">
          <UserRound className="h-2.5 w-2.5" aria-hidden="true" />
          {t('Liste synchronisée')}
        </p>
      </div>
    </div>
  )
}

function SecurityRow({ onDone }: { onDone: () => void }) {
  const t = usePhrase()
  const [armed, setArmed] = useState(false)
  const [pending, setPending] = useState(false)

  if (!armed) {
    return (
      <MenuButton icon={<Shield className="h-4 w-4" />} onClick={() => setArmed(true)}>
        {t('Sécurité des sessions')}
      </MenuButton>
    )
  }

  return (
    <div className="rounded-card bg-surface-muted p-2">
      <p className="text-micro leading-relaxed text-ink-muted">
        {t('Fermer toutes les sessions, y compris celle-ci ?')}
      </p>
      <div className="mt-2 flex gap-1">
        <Button
          size="xs"
          disabled={pending}
          className="flex-1"
          onClick={async () => {
            setPending(true)
            await authClient.revokeSessions()
            await authClient.signOut()
            onDone()
            window.location.reload()
          }}
        >
          {pending ? <Loader2 className="animate-spin" /> : null}
          {t('Tout fermer')}
        </Button>
        <Button size="xs" variant="outline" className="flex-1" onClick={() => setArmed(false)}>
          {t('Annuler')}
        </Button>
      </div>
    </div>
  )
}

function SignOutRow() {
  const t = usePhrase()
  const [pending, setPending] = useState(false)

  return (
    <MenuButton
      icon={<LogOut className="h-4 w-4" />}
      onClick={async () => {
        setPending(true)
        await authClient.signOut()
        window.location.reload()
      }}
    >
      {pending ? t('Déconnexion…') : t('Déconnexion')}
    </MenuButton>
  )
}

function DangerRow() {
  const t = usePhrase()
  const [armed, setArmed] = useState(false)
  const [pending, setPending] = useState(false)

  if (!armed) {
    return (
      <MenuButton
        icon={<Trash2 className="h-4 w-4" />}
        tone="danger"
        onClick={() => setArmed(true)}
      >
        {t('Supprimer le compte')}
      </MenuButton>
    )
  }

  return (
    <div className="rounded-card border border-down/40 bg-down-soft p-2">
      <p className="text-micro leading-relaxed text-ink">
        {t('Supprime définitivement le compte, la liste de suivi et les écrans enregistrés.')}
      </p>
      <div className="mt-2 flex gap-1">
        <Button
          size="xs"
          variant="destructive"
          disabled={pending}
          className="flex-1"
          onClick={async () => {
            setPending(true)
            await authClient.deleteUser()
            // eslint-disable-next-line @next/next/no-location-assign-relative-destination
            window.location.href = '/'
          }}
        >
          {pending ? <Loader2 className="animate-spin" /> : null}
          {t('Supprimer')}
        </Button>
        <Button size="xs" variant="outline" className="flex-1" onClick={() => setArmed(false)}>
          {t('Annuler')}
        </Button>
      </div>
    </div>
  )
}

function MenuLink({
  href,
  icon,
  onNavigate,
  children,
}: {
  href: AppHref
  icon: React.ReactNode
  onNavigate: () => void
  children: React.ReactNode
}) {
  return (
    <Link
      href={href}
      role="menuitem"
      onClick={onNavigate}
      className="flex items-center gap-2.5 rounded-card px-2 py-2 text-sm text-ink transition-colors duration-150 hover:bg-surface-muted"
    >
      <span className="shrink-0 text-ink-muted" aria-hidden="true">
        {icon}
      </span>
      {children}
    </Link>
  )
}

function MenuButton({
  icon,
  onClick,
  tone = 'default',
  children,
}: {
  icon: React.ReactNode
  onClick: () => void
  tone?: 'default' | 'danger'
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className={`flex w-full items-center gap-2.5 rounded-card px-2 py-2 text-left text-sm transition-colors duration-150 ${
        tone === 'danger' ? 'text-down hover:bg-down-soft' : 'text-ink hover:bg-surface-muted'
      }`}
    >
      <span className="shrink-0 opacity-70" aria-hidden="true">
        {icon}
      </span>
      {children}
    </button>
  )
}
