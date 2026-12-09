'use client'

import { emailOTPClient } from 'better-auth/client/plugins'
import { createAuthClient } from 'better-auth/react'

/**
 * Client Better Auth côté navigateur — hooks réactifs (`useSession`) et actions
 * (inscription, connexion mot de passe, code OTP email, OAuth, gestion de session).
 */
export const authClient = createAuthClient({
  plugins: [emailOTPClient()],
})

export const { useSession, signIn, signUp, signOut } = authClient
