import { redirect } from 'next/navigation'

import { HELP_CENTER_URL } from '@/lib/help-center'

export default function AideRubriqueRedirectPage() {
  redirect(HELP_CENTER_URL)
}
