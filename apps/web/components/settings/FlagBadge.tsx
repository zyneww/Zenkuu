'use client'

import { currencyFlagCode, languageFlagCode } from '@/components/settings/flags'

/**
 * Emblèmes de devises crypto / métaux / devises majeures (façon RootData).
 * En variante `rootdata`, USD porte le disque vert `$` et EUR le disque bleu `€`
 * (comme sur la fenêtre Devise de RootData) ; toutes les autres monnaies fiat
 * affichent leur drapeau rond SVG auto-hébergé (`/flags/{cc}.svg`), net sous Windows.
 */
const BRAND_BADGES: Record<string, { bg: string; glyph: string }> = {
  USD: { bg: '#16a34a', glyph: '$' },
  EUR: { bg: '#2563eb', glyph: '€' },
  BTC: { bg: '#f7931a', glyph: '₿' },
  BITS: { bg: '#f7931a', glyph: 'μ' },
  SATS: { bg: '#f7931a', glyph: '丰' },
  ETH: { bg: '#627eea', glyph: 'Ξ' },
  SOL: { bg: '#7c3aed', glyph: '◎' },
  BNB: { bg: '#eab308', glyph: 'B' },
  XRP: { bg: '#23292f', glyph: '✕' },
  LTC: { bg: '#345d9d', glyph: 'Ł' },
  BCH: { bg: '#0ac18e', glyph: '₿' },
  LINK: { bg: '#2a5ada', glyph: '⬡' },
  DOT: { bg: '#e6007a', glyph: '●' },
  XLM: { bg: '#0f172a', glyph: '✦' },
  EOS: { bg: '#1e293b', glyph: '◈' },
  YFI: { bg: '#006ae3', glyph: 'Y' },
  XAU: { bg: '#d97706', glyph: 'Au' },
  XAG: { bg: '#64748b', glyph: 'Ag' },
}

export function CurrencyBadge({
  code,
  size = 32,
  variant = 'rootdata',
}: {
  code: string
  size?: number
  /** `rootdata` : pastille `$` verte (USD) & `€` bleue (EUR) + drapeaux SVG pour toutes les autres fiat. `flag` : toujours le drapeau SVG. */
  variant?: 'rootdata' | 'flag'
}) {
  const upper = code.toUpperCase()
  const flagCode = currencyFlagCode(upper)

  if (variant === 'rootdata' && (upper === 'USD' || upper === 'EUR')) {
    const badge = BRAND_BADGES[upper]!
    return (
      <span
        aria-hidden="true"
        className="inline-flex shrink-0 items-center justify-center rounded-full font-bold leading-none text-white"
        style={{
          width: size,
          height: size,
          backgroundColor: badge.bg,
          fontSize: Math.round(size * 0.48),
        }}
      >
        {badge.glyph}
      </span>
    )
  }

  if (flagCode) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- SVG statique local auto-hébergé (/public/flags)
      <img
        src={`/flags/${flagCode}.svg`}
        alt=""
        width={size}
        height={size}
        loading="lazy"
        decoding="async"
        aria-hidden="true"
        className="shrink-0 rounded-full object-cover ring-1 ring-border-subtle/50"
        style={{ width: size, height: size }}
      />
    )
  }

  const brand = BRAND_BADGES[upper]
  return (
    <span
      aria-hidden="true"
      className="inline-flex shrink-0 items-center justify-center rounded-full font-bold leading-none text-white"
      style={{
        width: size,
        height: size,
        backgroundColor: brand?.bg ?? '#475569',
        fontSize: Math.round(size * (brand && brand.glyph.length > 1 ? 0.38 : 0.48)),
      }}
    >
      {brand?.glyph ?? upper.slice(0, 2)}
    </span>
  )
}

export function LanguageFlagBadge({
  code,
  size = 20,
}: {
  code: string
  size?: number
}) {
  const flagCode = languageFlagCode(code)
  if (!flagCode) return null
  return (
    // eslint-disable-next-line @next/next/no-img-element -- SVG statique local auto-hébergé (/public/flags)
    <img
      src={`/flags/${flagCode}.svg`}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      aria-hidden="true"
      className="shrink-0 rounded-full object-cover ring-1 ring-border-subtle/50"
      style={{ width: size, height: size }}
    />
  )
}
