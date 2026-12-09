import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { nextCookies } from 'better-auth/next-js'
import { emailOTP } from 'better-auth/plugins'

import {
  account,
  claimAnonymousData,
  deleteUserData,
  getDb,
  session,
  user,
  verification,
} from '@zenkuu/db'

import { loginCodeEmail, sendMail } from '@/lib/mailer'
import { SITE_URL } from '@/lib/site'
import { readVisitorId } from '@/lib/visitor'

/**
 * Instance serveur Better Auth — auto-hébergée sur Turso (Drizzle SQLite) + Resend.
 *
 * Initialisation paresseuse : un build ou un environnement sans `TURSO_DATABASE_URL`
 * ne lève pas au chargement du module et dégrade proprement (503 sur `/api/auth/*`,
 * session `null` côté serveur).
 */
function buildAuth() {
  const db = getDb()
  if (!db) return null

  const socialProviders: Record<string, { clientId: string; clientSecret: string }> = {}
  if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
    socialProviders.google = {
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    }
  }
  if (process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET) {
    socialProviders.github = {
      clientId: process.env.GITHUB_CLIENT_ID,
      clientSecret: process.env.GITHUB_CLIENT_SECRET,
    }
  }

  return betterAuth({
    appName: 'ZENKUU',
    baseURL: process.env.BETTER_AUTH_URL?.trim() || SITE_URL,
    secret: process.env.BETTER_AUTH_SECRET?.trim(),
    trustedOrigins: [SITE_URL, 'http://localhost:3000', 'http://127.0.0.1:3000'],
    database: drizzleAdapter(db, {
      provider: 'sqlite',
      schema: { user, session, account, verification },
    }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
      autoSignIn: true,
    },
    session: {
      expiresIn: 60 * 60 * 24 * 60, // 60 jours
      updateAge: 60 * 60 * 24, // rafraîchissement journalier
      cookieCache: {
        enabled: true,
        maxAge: 60 * 5, // cache cookie signé 5 min pour limiter les lectures DB
      },
    },
    user: {
      deleteUser: {
        enabled: true,
        beforeDelete: async (u) => {
          await deleteUserData(u.id)
        },
      },
    },
    ...(Object.keys(socialProviders).length > 0 ? { socialProviders } : {}),
    databaseHooks: {
      session: {
        create: {
          after: async (createdSession) => {
            try {
              const visitorId = await readVisitorId()
              if (visitorId && visitorId !== createdSession.userId) {
                await claimAnonymousData(visitorId, createdSession.userId)
              }
            } catch {
              // Appel hors contexte de requête HTTP (test ou script) : sans incident.
            }
          },
        },
      },
    },
    plugins: [
      emailOTP({
        otpLength: 6,
        expiresIn: 60 * 15,
        async sendVerificationOTP({ email, otp, type }) {
          const subjectPrefix =
            type === 'forget-password'
              ? 'Réinitialisation de mot de passe'
              : type === 'email-verification'
                ? 'Vérification de votre adresse'
                : 'Code de connexion'
          const mail = loginCodeEmail({ code: otp, minutes: 15 })
          await sendMail({
            to: email,
            subject: `ZENKUU — ${subjectPrefix} : ${otp}`,
            html: mail.html,
            text: mail.text,
          })
        },
      }),
      // Doit toujours rester le DERNIER plugin de la liste pour Next.js App Router.
      nextCookies(),
    ],
  })
}

let cachedAuth: ReturnType<typeof buildAuth> | undefined

export function getAuth() {
  if (cachedAuth === undefined) {
    cachedAuth = buildAuth()
  }
  return cachedAuth
}
