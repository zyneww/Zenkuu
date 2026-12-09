import { Link } from '@/i18n/navigation'

import { AuthAside } from '@/components/account/AuthAside'
import { AuthPageForm } from '@/components/account/AuthPageForm'
import type { AuthMode } from '@/components/account/auth-mode'
import { SocialButtons } from '@/components/account/SocialButtons'
import { getPhrase } from '@/lib/content'

export async function AuthPageView({
  mode,
  configured,
  enabled,
}: {
  mode: AuthMode
  configured: readonly string[]
  enabled: boolean
}) {
  const t = await getPhrase()
  const signup = mode === 'signup'

  return (
    <div className="bleed -my-6 grid lg:min-h-[38rem] lg:grid-cols-2">
      <AuthAside
        shieldLabel={t('Écu ZENKUU')}
        readOnlyNotice={t(
          'ZENKUU est un site d’information en lecture seule. Aucun dépôt, aucun retrait, aucun ordre — le compte ne sert qu’à retrouver vos listes de suivi.',
        )}
        slogan={t('D’abord comprendre. Ensuite décider.')}
        tagline={t(
          'Les cotations, les classements et les listes de suivi de ZENKUU s’utilisent sans compte. Celui-ci ne sert qu’à les emporter d’un appareil à l’autre.',
        )}
      />

      <div className="flex items-center justify-center px-5 py-10 sm:px-8 lg:px-12">
        <div className="w-full max-w-sm space-y-6">
          <header className="space-y-2">
            <h1 className="display-md text-ink">
              {signup ? t('Créer un compte') : t('Se connecter')}
            </h1>
            <p className="text-sm leading-relaxed text-ink-muted">
              {signup
                ? t(
                    'Créez votre compte ZENKUU par e-mail et mot de passe ou via un code à usage unique pour synchroniser vos listes de suivi.',
                  )
                : t('Connectez-vous à votre compte ZENKUU pour retrouver vos listes et écrans enregistrés.')}
            </p>
          </header>

          {enabled ? null : (
            <p
              role="status"
              className="rounded-card border border-border-subtle bg-surface-muted px-3 py-2.5 text-xs leading-relaxed text-ink-muted"
            >
              {t(
                'Les comptes ne sont pas activés sur cette instance : le formulaire ci-dessous n’enverra rien. Tout le reste du site fonctionne normalement, et vos listes de suivi restent enregistrées dans ce navigateur.',
              )}
            </p>
          )}

          <AuthPageForm mode={mode} />

          {configured.length > 0 ? (
            <>
              <div className="flex items-center gap-3">
                <span className="h-px flex-1 bg-border-subtle" aria-hidden="true" />
                <span className="text-xs text-ink-muted">{t('Ou continuer avec')}</span>
                <span className="h-px flex-1 bg-border-subtle" aria-hidden="true" />
              </div>
              <SocialButtons mode={mode} configured={configured} layout="stack" />
            </>
          ) : null}

          <p className="text-center text-sm text-ink-muted">
            {signup ? t('Vous avez déjà un compte ?') : t('Pas encore de compte ?')}{' '}
            <Link
              href={signup ? '/connexion' : '/inscription'}
              className="font-medium text-ink underline-offset-4 hover:underline"
            >
              {signup ? t('Se connecter') : t('S’inscrire')}
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
