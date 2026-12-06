'use client'

import { PanelRight, PanelRightClose, Sparkles } from 'lucide-react'
import { useSyncExternalStore } from 'react'

import { usePhrase } from '@/components/locale/ContentProvider'
import { IconButton } from '@/components/ui/IconButton'
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from '@/components/ui/drawer'

const STORAGE_KEY = 'zenkuu-right-sidebar'
const LOCAL_EVENT = 'zenkuu:right-sidebar'

type SidebarPreference = '' | 'collapsed' | 'expanded'

function subscribe(onChange: () => void): () => void {
  window.addEventListener('storage', onChange)
  window.addEventListener(LOCAL_EVENT, onChange)
  return () => {
    window.removeEventListener('storage', onChange)
    window.removeEventListener(LOCAL_EVENT, onChange)
  }
}

function readPreference(): SidebarPreference {
  try {
    const val = localStorage.getItem(STORAGE_KEY)
    if (val === 'collapsed' || val === 'expanded') return val
    return ''
  } catch {
    return ''
  }
}

function writePreference(next: SidebarPreference): void {
  try {
    if (next === '') localStorage.removeItem(STORAGE_KEY)
    else localStorage.setItem(STORAGE_KEY, next)
  } catch {
    /* Navigation privée stricte : le choix ne survit pas à la session. */
  }
  window.dispatchEvent(new Event(LOCAL_EVENT))
}

/**
 * Panneau latéral droit unifié (Accueil & Fiches actif) — calqué sur `#right-sidebar` de CoinGecko :
 * - `< 1200px` (`2lg`) : languette flottante + tiroir latéral (`Drawer`), aucun encombrement dans le flux.
 * - `1200px – 1500px` : rail vertical replié de `48px` (`w-12`) par défaut, dépliable au clic.
 * - `>= 1501px` (`cg-wide`) : ouvert par défaut à `288px` (`w-[288px]`), repliable en `48px` au clic.
 *
 * En mode par défaut (`preference === ''`), la bascule 48px ↔ 288px est pilotée en CSS pur
 * (`2lg:` / `cg-wide:`), garantissant zéro écart d'hydratation SSR/client et une adaptation
 * immédiate au redimensionnement de la fenêtre.
 */
export function CollapsibleRightSidebar({
  ariaLabel,
  title,
  tabLabel,
  count,
  children,
}: {
  ariaLabel: string
  title: string
  tabLabel: string
  count?: number
  children: React.ReactNode
}) {
  const t = usePhrase()
  const preference = useSyncExternalStore<SidebarPreference>(
    subscribe,
    readPreference,
    () => '',
  )

  const openPanel = () => writePreference('expanded')
  const closePanel = () => writePreference('collapsed')

  const showCollapsedClass =
    preference === 'collapsed'
      ? 'hidden 2lg:flex'
      : preference === 'expanded'
        ? 'hidden'
        : 'hidden 2lg:flex cg-wide:hidden'

  const showExpandedClass =
    preference === 'expanded'
      ? 'hidden 2lg:flex'
      : preference === 'collapsed'
        ? 'hidden'
        : 'hidden cg-wide:flex'

  return (
    <>
      {/* Mobile / Tablette (< 1200px / 2lg) : languette flottante + tiroir droit */}
      <Drawer direction="right">
        <DrawerTrigger asChild>
          <button
            type="button"
            title={t('Afficher les actualités')}
            className="fixed right-0 top-1/2 z-30 flex -translate-y-1/2 flex-col items-center gap-2 rounded-l-card border border-r-0 border-border-subtle bg-surface px-2 py-3 text-ink-muted shadow-overlay transition-colors duration-150 hover:text-ink 2lg:hidden"
          >
            <Sparkles className="h-4 w-4 text-brand" aria-hidden="true" />
            <span className="text-micro font-medium [writing-mode:vertical-rl]">
              {tabLabel}
              {count && count > 0 ? ` · ${count}` : ''}
            </span>
          </button>
        </DrawerTrigger>

        <DrawerContent className="h-full w-[22rem] max-w-[90vw] bg-canvas 2lg:hidden">
          <DrawerHeader className="shrink-0 border-b border-border-subtle">
            <DrawerTitle className="flex items-center gap-1.5 text-sm">
              <Sparkles className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
              {title}
            </DrawerTitle>
          </DrawerHeader>

          <div className="scrollbar-none min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4">
            {children}
          </div>
        </DrawerContent>
      </Drawer>

      {/* Desktop replié : rail vertical exact de 48px (w-12), comme CoinGecko */}
      <aside
        data-right-sidebar="collapsed"
        aria-label={ariaLabel}
        className={`${showCollapsedClass} w-12 shrink-0 flex-col items-center border-l border-border-subtle bg-canvas py-3`}
      >
        <button
          type="button"
          onClick={openPanel}
          aria-expanded={false}
          title={t('Afficher les actualités')}
          className="sticky top-4 flex flex-col items-center gap-2 rounded-card px-2 py-2.5 text-ink-muted transition-colors duration-150 hover:bg-surface-muted hover:text-ink"
        >
          <PanelRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="text-micro font-medium [writing-mode:vertical-rl]">
            {tabLabel}
            {count && count > 0 ? ` · ${count}` : ''}
          </span>
        </button>
      </aside>

      {/* Desktop déplié : panneau exact de 288px (18rem), filet gauche + scroll interne */}
      <aside
        data-right-sidebar="expanded"
        aria-label={ariaLabel}
        className={`${showExpandedClass} w-[288px] shrink-0 flex-col border-l border-border-subtle bg-canvas px-4`}
      >
        <div className="sticky top-4 flex max-h-[calc(100dvh-2rem)] flex-col">
          <div className="flex shrink-0 items-center gap-2 pb-2.5">
            <IconButton
              size="icon-xs"
              variant="ghost"
              onClick={closePanel}
              label={t('Masquer les actualités')}
              icon={PanelRightClose}
              className="shrink-0"
            />
            <h2 className="flex min-w-0 items-center gap-1.5 text-xs font-semibold text-ink">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-brand" aria-hidden="true" />
              <span className="truncate">{title}</span>
            </h2>
          </div>

          <div className="scrollbar-none min-h-0 flex-1 overflow-y-auto overscroll-contain">
            {children}
          </div>
        </div>
      </aside>
    </>
  )
}
