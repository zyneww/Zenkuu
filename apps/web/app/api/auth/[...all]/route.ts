import { NextResponse } from 'next/server'
import { toNextJsHandler } from 'better-auth/next-js'

import { getAuth } from '@/lib/auth'

function unavailable() {
  return NextResponse.json(
    { error: 'Service d’authentification non configuré sur cette instance.' },
    { status: 503 },
  )
}

export async function GET(request: Request) {
  const auth = getAuth()
  if (!auth) return unavailable()
  return toNextJsHandler(auth).GET(request)
}

export async function POST(request: Request) {
  const auth = getAuth()
  if (!auth) return unavailable()
  return toNextJsHandler(auth).POST(request)
}
