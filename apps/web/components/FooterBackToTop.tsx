'use client'

import { ArrowUp } from 'lucide-react'

import { usePhrase } from '@/components/locale/ContentProvider'

/** Bouton « Haut de page » inspiré de la section Utility du Helsinki Design System. */
export function FooterBackToTop() {
  const t = usePhrase()

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      className="group inline-flex h-9 shrink-0 items-center gap-2 rounded-lg border border-border-subtle bg-surface px-3.5 text-xs font-semibold text-ink transition-colors hover:border-ink/30 hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
    >
      <span>{t('Haut de page')}</span>
      <ArrowUp
        className="size-3.5 text-ink-muted transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:text-ink"
        aria-hidden="true"
      />
    </button>
  )
}
