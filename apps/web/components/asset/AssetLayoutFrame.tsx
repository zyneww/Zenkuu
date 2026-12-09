'use client'

import { useEffect, useRef, useState } from 'react'

/**
 * Cadre 3 colonnes fidèle à CoinGecko (Photo 2) :
 * - Gauche : rail fixe 332–344px (identité, prix, suivi, métriques, détails, convertisseur).
 * - Centre : colonne fluide (onglets, jauges RootData, graphique TradingView, comparateur, marchés).
 * - Droite : panneau collapsible 288px Insights & Actualités (`aside`).
 *
 * La barre d'accompagnement collante se pose à `top-[var(--header-height)]` juste
 * sous l'en-tête TradingView sticky.
 */
export function AssetLayoutFrame({
  rail,
  identity,
  aside,
  children,
}: {
  rail: React.ReactNode
  identity?: React.ReactNode
  aside?: React.ReactNode
  children: React.ReactNode
}) {
  const { sentinelRef, stuck } = useStuck()

  return (
    <>
      <div className="sticky top-[var(--header-height)] z-30 h-0">
        <div
          aria-hidden={!stuck}
          inert={!stuck}
          className={`absolute inset-x-0 top-0 flex h-13 items-center gap-4 border-b border-border-subtle bg-canvas/95 px-[15px] backdrop-blur-md transition-opacity duration-200 cg-wide:px-4 ${
            stuck ? 'visible opacity-100' : 'invisible opacity-0'
          }`}
        >
          <div className="flex min-w-0 flex-1 items-center gap-2">{identity}</div>
        </div>
      </div>

      <div
        {...(aside ? { 'data-sidebar-page': '' } : {})}
        className="flex items-stretch overflow-x-clip pt-2"
      >
        <div className={`min-w-0 flex-1${aside ? ' 2lg:px-[15px] cg-wide:px-4' : ''}`}>
          <div ref={sentinelRef} aria-hidden="true" className="h-px" />

          <div className="cg-asset-grid grid grid-cols-1 items-start gap-6 2lg:grid-cols-[332px_minmax(0,1fr)] 2lg:gap-0 cg-wide:grid-cols-[344px_minmax(0,1fr)]">
            <div className="cg-asset-rail asset-rail min-w-0">{rail}</div>
            <div className="cg-asset-center min-w-0">{children}</div>
          </div>
        </div>

        <div className="contents">{aside}</div>
      </div>
    </>
  )
}

function useStuck(): { sentinelRef: React.RefObject<HTMLDivElement | null>; stuck: boolean } {
  const sentinelRef = useRef<HTMLDivElement>(null)
  const [stuck, setStuck] = useState(false)

  useEffect(() => {
    const sentinel = sentinelRef.current
    if (!sentinel || typeof IntersectionObserver === 'undefined') return

    const header = document.querySelector<HTMLElement>('[data-site-header]')
    const offset = header ? Math.round(header.getBoundingClientRect().height) : 64

    const observer = new IntersectionObserver(
      ([entry]) => setStuck(!entry?.isIntersecting),
      { rootMargin: `-${offset}px 0px 0px 0px`, threshold: 0 },
    )

    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [])

  return { sentinelRef, stuck }
}
