'use client'

import { useState } from 'react'

import { monogram } from '@/components/asset/monogram'
import { cn } from '@/lib/utils'

/**
 * Vignette / logo distant résilient :
 * - Gère `onError` ET les réponses vides (`naturalWidth < 2`).
 * - `referrerPolicy="no-referrer"` pour éviter les blocages anti-hotlink.
 * - Retombe toujours sur un monogramme net aux jetons du thème.
 */
export function SafeAvatar({
  src,
  name,
  symbol,
  size = 20,
  rounded = 'full',
  className,
}: {
  src?: string | null
  name: string
  symbol?: string | null
  size?: number
  rounded?: 'full' | 'md'
  className?: string
}) {
  const [failed, setFailed] = useState(false)
  const radius = rounded === 'full' ? 'rounded-full' : 'rounded-control'
  const validSrc =
    src && (src.startsWith('https://') || src.startsWith('http://') || src.startsWith('/'))
      ? src.startsWith('http://')
        ? `https://${src.slice('http://'.length)}`
        : src
      : null

  if (validSrc && !failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- domaines d'icônes variables avec garde onError
      <img
        src={validSrc}
        alt=""
        aria-hidden="true"
        width={size}
        height={size}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        onLoad={(event) => {
          if (event.currentTarget.naturalWidth < 2) setFailed(true)
        }}
        className={cn(
          'shrink-0 border border-border-subtle/60 bg-surface-muted object-cover',
          radius,
          className,
        )}
        style={{ width: size, height: size }}
      />
    )
  }

  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex shrink-0 items-center justify-center bg-brand-soft font-bold text-brand-strong',
        radius,
        className,
      )}
      style={{ width: size, height: size, fontSize: Math.max(9, Math.round(size * 0.42)) }}
    >
      {monogram(name, symbol ?? name)}
    </span>
  )
}
