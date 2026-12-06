'use client'

import { CollapsibleRightSidebar } from '@/components/layout/CollapsibleRightSidebar'
import { usePhrase } from '@/components/locale/ContentProvider'

/**
 * Colonne d'actualités d'une fiche actif — délègue au composant unifié
 * `CollapsibleRightSidebar` (tiroir `< 1200px`, rail `48px` de `1200px` à `1500px`,
 * panneau `288px` dès `1501px`, état mémorisé).
 */
export function AssetNewsAside({
  children,
  count,
}: {
  children: React.ReactNode
  count: number
}) {
  const t = usePhrase()

  return (
    <CollapsibleRightSidebar
      ariaLabel={t('Actualités de l’actif')}
      title={t('Ce qui s’est passé')}
      tabLabel={t('Actualités')}
      count={count}
    >
      {children}
    </CollapsibleRightSidebar>
  )
}
