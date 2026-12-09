import { redirect } from 'next/navigation'

import { HELP_CENTER_URL } from '@/lib/help-center'

/**
 * Redirige toute visite sur `/aide` (ou `/help`) vers la documentation GitBook ZENKUU.
 */
export default function AidePage() {
  redirect(HELP_CENTER_URL)
}
