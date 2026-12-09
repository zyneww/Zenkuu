/**
 * URL publique de la documentation GitBook ZENKUU (« Centre d'aide »).
 * Surchargeable via `NEXT_PUBLIC_GITBOOK_URL` (ex. domaine personnalisé `https://docs.zenkuu.com`).
 */
const configured = process.env.NEXT_PUBLIC_GITBOOK_URL?.trim()

export const HELP_CENTER_URL = (
  configured && configured.startsWith('https://')
    ? configured
    : 'https://zenkuu.gitbook.io/zenkuu-docs/'
) as `https://${string}`
