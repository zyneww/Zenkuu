'use client'

import { ArrowLeft, Loader2, Mail, ShieldCheck } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { REGEXP_ONLY_DIGITS } from 'input-otp'

import { usePhrase } from '@/components/locale/ContentProvider'
import { emphasise, fill } from '@/components/locale/emphasise'
import { Button } from '@/components/ui/button'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group'
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp'
import { authClient } from '@/lib/auth-client'

type Step = 'email' | 'code'

/**
 * Formulaire de connexion sans mot de passe par code OTP 6 chiffres (Better Auth + Resend).
 */
export function LoginForm({
  visible = true,
  density = 'overlay',
  hideHeading = false,
}: {
  visible?: boolean
  density?: 'overlay' | 'panel'
  hideHeading?: boolean
}) {
  const t = usePhrase()
  const [step, setStep] = useState<Step>('email')
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [emailError, setEmailError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  const emailRef = useRef<HTMLInputElement>(null)
  const codeRef = useRef<HTMLInputElement>(null)

  const [prevVisible, setPrevVisible] = useState(visible)
  if (prevVisible !== visible) {
    setPrevVisible(visible)
    if (!visible) {
      setStep('email')
      setCode('')
      setError(null)
    }
  }

  useEffect(() => {
    if (!visible) return
    const target = step === 'email' ? emailRef.current : codeRef.current
    target?.focus()
  }, [visible, step])

  async function send(event: React.FormEvent) {
    event.preventDefault()
    setError(null)

    const cleanEmail = email.trim().toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setEmailError(t('Cette adresse semble incomplète — il manque un « @ » ou un domaine.'))
      emailRef.current?.focus()
      return
    }

    setPending(true)
    try {
      const res = await authClient.emailOtp.sendVerificationOtp({
        email: cleanEmail,
        type: 'sign-in',
      })
      if (res.error) {
        setError(res.error.message || t('Le courriel n’a pas pu partir. Réessayez dans un instant.'))
        return
      }
      setStep('code')
    } catch {
      setError(t('Le courriel n’a pas pu partir. Réessayez dans un instant.'))
    } finally {
      setPending(false)
    }
  }

  async function verify(event: React.FormEvent) {
    event.preventDefault()
    setError(null)
    if (code.length < 6) {
      setError(t('Saisissez les six chiffres du code reçu par e-mail.'))
      return
    }

    setPending(true)
    try {
      const res = await authClient.signIn.emailOtp({
        email: email.trim().toLowerCase(),
        otp: code,
      })
      if (res.error) {
        setError(res.error.message || t('Code incorrect ou expiré.'))
        return
      }
      window.location.reload()
    } catch {
      setError(t('La connexion a échoué. Réessayez.'))
    } finally {
      setPending(false)
    }
  }

  const compact = density === 'panel'

  if (step === 'email') {
    return (
      <form onSubmit={send} className={compact ? 'space-y-3' : 'space-y-4'}>
        {hideHeading ? null : (
          <div className="space-y-1.5">
            <h2 className={compact ? 'text-sm font-semibold text-ink' : 'display-sm text-ink'}>
              {t('Connexion par code')}
            </h2>
            <p className="text-micro leading-relaxed text-ink-muted">
              {t(
                'Nous envoyons un code à six chiffres à votre adresse e-mail. S’il n’existe aucun compte, il sera créé automatiquement.',
              )}
            </p>
          </div>
        )}

        <Field data-invalid={emailError !== null}>
          <FieldLabel htmlFor="courriel-connexion" className="text-xs font-medium text-ink">
            {t('Adresse électronique')}
          </FieldLabel>
          <InputGroup size="sm">
            <InputGroupInput
              id="courriel-connexion"
              ref={emailRef}
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value)
                if (emailError) setEmailError(null)
              }}
              placeholder={t('vous@exemple.fr')}
              aria-label={t('Adresse électronique')}
              aria-invalid={emailError !== null}
              aria-describedby={emailError ? 'courriel-connexion-erreur' : undefined}
            />
            <InputGroupAddon>
              <Mail />
            </InputGroupAddon>
          </InputGroup>
          {emailError ? <FieldError id="courriel-connexion-erreur">{emailError}</FieldError> : null}
        </Field>

        {error ? <Feedback>{error}</Feedback> : null}

        <Button type="submit" size="sm" disabled={pending} className="w-full">
          {pending ? <Loader2 className="animate-spin" /> : null}
          {pending ? t('Envoi…') : t('Recevoir un code')}
        </Button>

        {compact ? (
          <p className="text-micro leading-relaxed text-ink-muted">
            {emphasise(
              t(
                'Un compte n’est **pas nécessaire** pour suivre un actif ou enregistrer un écran. Il sert à retrouver la même liste sur un autre appareil.',
              ),
              'font-medium text-ink',
            )}
          </p>
        ) : null}
      </form>
    )
  }

  return (
    <form onSubmit={verify} className={compact ? 'space-y-3' : 'space-y-4'}>
      <div className="space-y-1.5">
        <button
          type="button"
          onClick={() => {
            setStep('email')
            setError(null)
          }}
          className="-ml-1 flex items-center gap-1 rounded-control px-1 py-0.5 text-xs text-ink-muted transition-colors hover:text-ink"
        >
          <ArrowLeft className="h-3 w-3" aria-hidden="true" />
          {t('Changer d’adresse')}
        </button>
        <h2 className={compact ? 'text-sm font-semibold text-ink' : 'display-sm text-ink'}>
          {t('Votre code')}
        </h2>
        <p className="text-micro leading-relaxed text-ink-muted">
          {fill(t('Envoyé à {adresse}. Il expire dans quinze minutes.'), {
            adresse: <span className="font-medium text-ink">{email}</span>,
          })}
        </p>
      </div>

      <Field>
        <FieldLabel htmlFor="code-connexion">{t('Code à six chiffres')}</FieldLabel>
        <InputOTP
          id="code-connexion"
          ref={codeRef}
          maxLength={6}
          value={code}
          onChange={setCode}
          pattern={REGEXP_ONLY_DIGITS}
          autoComplete="one-time-code"
          containerClassName="justify-center"
          aria-label={t('Code à six chiffres')}
        >
          <InputOTPGroup>
            {[0, 1, 2, 3, 4, 5].map((index) => (
              <InputOTPSlot key={index} index={index} className="tabular size-11 text-base" />
            ))}
          </InputOTPGroup>
        </InputOTP>
      </Field>

      {error ? <Feedback>{error}</Feedback> : null}

      <Button type="submit" size="sm" disabled={pending} className="w-full">
        {pending ? <Loader2 className="animate-spin" /> : null}
        {pending ? t('Vérification…') : t('Se connecter')}
      </Button>

      <p className="flex items-start gap-1.5 text-micro leading-relaxed text-ink-muted">
        <ShieldCheck className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
        {t('Ce que vous avez déjà suivi ou surveillé depuis ce navigateur rejoindra votre compte.')}
      </p>
    </form>
  )
}

function Feedback({ children }: { children: React.ReactNode }) {
  return (
    <p
      role="status"
      className="rounded-control border border-down/40 bg-down-soft px-3 py-2 text-xs leading-relaxed text-ink"
    >
      {children}
    </p>
  )
}
