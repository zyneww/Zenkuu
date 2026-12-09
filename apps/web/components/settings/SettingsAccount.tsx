'use client'

import { Loader2, Mail, ShieldCheck, Trash2, UserRound } from 'lucide-react'
import { useState } from 'react'

import { AuthDialog } from '@/components/account/AuthDialog'
import { usePhrase } from '@/components/locale/ContentProvider'
import { PasswordCard } from '@/components/settings/PasswordCard'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { authClient, useSession } from '@/lib/auth-client'

/**
 * Rubrique « Compte » des paramètres — branchée sur Better Auth (`useSession`).
 */
export function SettingsAccount() {
  const t = usePhrase()
  const { data: sessionData, isPending } = useSession()
  const [authOpen, setAuthOpen] = useState<'signin' | 'signup' | null>(null)

  if (isPending) {
    return <Skeleton className="h-40 rounded-card bg-surface-muted" aria-hidden="true" />
  }

  const user = sessionData?.user
  if (!user) {
    return (
      <section className="space-y-4">
        <Heading
          title={t('Compte')}
          description={t(
            'Vous n’êtes pas connecté. Ce n’est pas un obstacle : la liste de suivi et les écrans enregistrés fonctionnent sans compte, rangés dans ce navigateur.',
          )}
        />

        <div className="rounded-card border border-border-subtle bg-surface p-4">
          <p className="text-sm leading-relaxed text-ink-muted">
            {t('Un compte synchronise vos listes de suivi et vos écrans enregistrés entre tous vos appareils.')}
          </p>

          <div className="mt-4 flex flex-wrap gap-2">
            <Button onClick={() => setAuthOpen('signin')}>
              <UserRound />
              {t('Se connecter')}
            </Button>
            <Button variant="outline" onClick={() => setAuthOpen('signup')}>
              {t('Créer un compte')}
            </Button>
          </div>
        </div>

        <AuthDialog
          open={authOpen !== null}
          mode={authOpen ?? 'signin'}
          onClose={() => setAuthOpen(null)}
          socialProviders={[]}
        />
      </section>
    )
  }

  const handle = user.name || user.email.split('@')[0] || 'zenkuu'

  return (
    <section className="space-y-4">
      <Heading
        title={t('Compte')}
        description={t('Gérez votre profil, votre mot de passe et vos sessions actives.')}
      />

      <HandleCard handle={handle} email={user.email} />
      <PasswordCard />
      <SessionsCard />
      <DangerCard />
    </section>
  )
}

function Heading({ title, description }: { title: string; description: string }) {
  return (
    <header className="space-y-1.5">
      <h2 className="display-sm text-ink">{title}</h2>
      <p className="max-w-2xl text-sm leading-relaxed text-ink-muted">{description}</p>
    </header>
  )
}

function HandleCard({ handle, email }: { handle: string; email: string }) {
  const t = usePhrase()
  const [draft, setDraft] = useState(handle)
  const [saved, setSaved] = useState(false)
  const [pending, setPending] = useState(false)

  const dirty = draft.trim() !== handle && draft.trim() !== ''

  async function save() {
    setPending(true)
    try {
      const res = await authClient.updateUser({ name: draft.trim() })
      if (!res.error) setSaved(true)
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="space-y-4 rounded-card border border-border-subtle bg-surface p-4">
      <Field>
        <Label htmlFor="pseudonyme" className="text-xs font-medium text-ink">
          {t('Nom ou pseudonyme')}
        </Label>
        <div className="flex gap-2">
          <Input
            id="pseudonyme"
            size="sm"
            type="text"
            value={draft}
            maxLength={40}
            onChange={(event) => {
              setDraft(event.target.value)
              setSaved(false)
            }}
            aria-label={t('Pseudonyme')}
            className="w-full max-w-xs"
          />
          <Button className="shrink-0" disabled={pending || !dirty} onClick={() => void save()}>
            {pending ? <Loader2 className="animate-spin" /> : null}
            {t('Enregistrer')}
          </Button>
        </div>
        <span className="mt-1.5 block text-micro text-ink-muted">
          {saved
            ? t('Enregistré. Votre avatar d’en-tête est mis à jour.')
            : t('Sert à l’affichage et à l’initiale de l’avatar.')}
        </span>
      </Field>

      <div>
        <span className="mb-1.5 block text-xs font-medium text-ink">
          {t('Adresse électronique')}
        </span>
        <p className="flex items-center gap-2 text-sm text-ink">
          <Mail className="h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
          {email}
        </p>
      </div>
    </div>
  )
}

function SessionsCard() {
  const t = usePhrase()
  const [pendingOne, setPendingOne] = useState(false)
  const [pendingAll, setPendingAll] = useState(false)

  return (
    <div className="space-y-3 rounded-card border border-border-subtle bg-surface p-4">
      <div className="space-y-1">
        <h3 className="flex items-center gap-2 text-sm font-medium text-ink">
          <ShieldCheck className="h-4 w-4 text-ink-muted" aria-hidden="true" />
          {t('Sessions')}
        </h3>
        <p className="text-xs leading-relaxed text-ink-muted">
          {t(
            'Une session dure soixante jours. « Tout fermer » révoque celles de tous vos appareils, y compris celui-ci.',
          )}
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          disabled={pendingOne}
          onClick={async () => {
            setPendingOne(true)
            await authClient.signOut()
            window.location.reload()
          }}
        >
          {t('Se déconnecter')}
        </Button>

        <Button
          variant="outline"
          disabled={pendingAll}
          onClick={async () => {
            setPendingAll(true)
            await authClient.revokeSessions()
            await authClient.signOut()
            window.location.reload()
          }}
        >
          {t('Tout fermer')}
        </Button>
      </div>
    </div>
  )
}

function DangerCard() {
  const t = usePhrase()
  const [pending, setPending] = useState(false)

  return (
    <div className="space-y-3 rounded-card border border-down/40 bg-surface p-4">
      <div className="space-y-1">
        <h3 className="flex items-center gap-2 text-sm font-medium text-ink">
          <Trash2 className="h-4 w-4 text-down" aria-hidden="true" />
          {t('Supprimer le compte')}
        </h3>
        <p className="text-xs leading-relaxed text-ink-muted">
          {t(
            'Efface immédiatement le compte, toutes ses sessions, sa liste de suivi et ses écrans enregistrés.',
          )}
        </p>
      </div>

      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button variant="outline" data-destructive>
            {t('Supprimer mon compte')}
          </Button>
        </AlertDialogTrigger>

        <AlertDialogContent className="border-border-subtle bg-overlay">
          <AlertDialogHeader>
            <AlertDialogTitle>{t('Supprimer définitivement ce compte ?')}</AlertDialogTitle>
            <AlertDialogDescription className="leading-relaxed">
              {t(
                'Le compte, la liste de suivi et les écrans enregistrés seront effacés immédiatement. Cette action est irréversible.',
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>{t('Annuler')}</AlertDialogCancel>
            <AlertDialogAction asChild>
              <Button
                variant="destructive"
                disabled={pending}
                onClick={async () => {
                  setPending(true)
                  await authClient.deleteUser()
                  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
                  window.location.href = '/'
                }}
              >
                {pending ? <Loader2 className="animate-spin" /> : null}
                {t('Confirmer la suppression')}
              </Button>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
