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
const WIDE_QUERY = '(min-width: 93.8125rem)' // 1501px (cg-wide)

type SidebarPreference = '' | 'collapsed' | 'expanded'

function subscribePreference(onChange: () => void): () => void {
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
    /* Navigation privée stricte. */
  }
  window.dispatchEvent(new Event(LOCAL_EVENT))
}

function subscribeWide(onChange: () => void): () => void {
  if (typeof window.matchMedia !== 'function') return () => {}
  const mq = window.matchMedia(WIDE_QUERY)
  mq.addEventListener('change', onChange)
  return () => mq.removeEventListener('change', onChange)
}

function readWide(): boolean {
  return typeof window.matchMedia === 'function' ? window.matchMedia(WIDE_QUERY).matches : false
}

/**
 * Panneau latéral droit unifié (Accueil & Fiches actifs) avec animation fluide :
 * - `< 1200px` (`2lg`) : languette flottante + tiroir latéral (`Drawer`).
 * - `>= 1200px` : conteneur unique qui anime sa largeur (`48px` ↔ `288px`) en
 *   `cubic-bezier(0.22, 1, 0.36, 1)` avec fondu croisé propre entre le rail
 *   vertical replié et le panneau complet (sans aucun saut de mise en page).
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
    subscribePreference,
    readPreference,
    () => '',
  )
  const isWide = useSyncExternalStore<boolean>(subscribeWide, readWide, () => false)

  const expanded =
    preference === 'expanded' ? true : preference === 'collapsed' ? false : isWide

  const openPanel = () => writePreference('expanded')
  const closePanel = () => writePreference('collapsed')

  // Largeur pilote CSS : suit le breakpoint `cg-wide` en SSR tant que l'utilisateur
  // n'a pas cliqué, puis anime de façon fluide entre 48px et 288px au clic.
  const widthClass =
    preference === 'expanded'
      ? 'w-[288px]'
      : preference === 'collapsed'
        ? 'w-12'
        : 'w-12 cg-wide:w-[288px]'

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

      {/* Desktop (>= 1200px) : conteneur unique avec transition fluide de largeur + fondu croisé */}
      <aside
        data-right-sidebar={expanded ? 'expanded' : 'collapsed'}
        aria-label={ariaLabel}
        className={`relative hidden shrink-0 overflow-x-clip border-l border-border-subtle bg-canvas transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none 2lg:flex ${widthClass}`}
      >
        {/* Rail vertical replié (48px) */}
        <div
          aria-hidden={expanded}
          inert={expanded}
          className={`absolute inset-y-0 left-0 flex w-12 flex-col items-center py-3 transition-all duration-200 ease-out motion-reduce:transition-none ${
            expanded
              ? 'pointer-events-none -translate-x-1 opacity-0'
              : 'translate-x-0 opacity-100 delay-75'
          }`}
        >
          <button
            type="button"
            onClick={openPanel}
            aria-expanded={false}
            title={t('Afficher les actualités')}
            className="sticky top-[calc(var(--header-height)+1rem)] flex flex-col items-center gap-2 rounded-card px-2 py-2.5 text-ink-muted transition-colors duration-150 hover:bg-surface-hover hover:text-ink"
          >
            <PanelRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="text-micro font-medium [writing-mode:vertical-rl]">
              {tabLabel}
              {count && count > 0 ? ` · ${count}` : ''}
            </span>
          </button>
        </div>

        {/* Panneau complet déplié (288px fixes à l'intérieur pour éviter tout reflow texte) */}
        <div
          aria-hidden={!expanded}
          inert={!expanded}
          className={`w-[288px] shrink-0 px-4 transition-all duration-250 ease-out motion-reduce:transition-none ${
            expanded
              ? 'translate-x-0 opacity-100 delay-75'
              : 'pointer-events-none translate-x-3 opacity-0'
          }`}
        >
          <div className="sticky top-[calc(var(--header-height)+0.75rem)] flex max-h-[calc(100dvh-var(--header-height)-1.5rem)] flex-col">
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

            <div className="scrollbar-none min-h-0 flex-1 overflow-y-auto overscroll-contain pb-4">
              {children}
            </div>
          </div>
        </div>
      </aside>
    </>
  )
}
