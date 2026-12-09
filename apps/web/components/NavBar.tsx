'use client'

import dynamic from 'next/dynamic'
import { Search } from 'lucide-react'
import { useCallback, useState } from 'react'

import { Link } from '@/i18n/navigation'
import { NAV_MENUS } from '@/content/navigation'
import { ZenkuuWordmark } from '@/components/BrandMark'
import { useContent, usePhrase } from '@/components/locale/ContentProvider'
import { AccountControl } from '@/components/account/AccountControl'
import type { AuthMode } from '@/components/account/auth-mode'
import { HeaderSettingsMenu } from '@/components/nav/HeaderSettingsMenu'
import { MobileNav } from '@/components/nav/MobileNav'
import { MobileTabBar } from '@/components/nav/MobileTabBar'
import { NavMenus } from '@/components/nav/NavMenus'
import { HeaderSearch } from '@/components/search/HeaderSearch'
import type { PreferenceTab } from '@/components/settings/PreferenceOverlay'
import { ThemeSync } from '@/components/settings/ThemeSync'
import { IconButton } from '@/components/ui/IconButton'

// Modales chargées à la demande uniquement à leur ouverture pour alléger le bundle initial.
const SearchOverlay = dynamic(
  () => import('@/components/search/SearchOverlay').then((m) => m.SearchOverlay),
  { ssr: false },
)
const PreferenceOverlay = dynamic(
  () => import('@/components/settings/PreferenceOverlay').then((m) => m.PreferenceOverlay),
  { ssr: false },
)
const AuthDialog = dynamic(
  () => import('@/components/account/AuthDialog').then((m) => m.AuthDialog),
  { ssr: false },
)

/**
 * En-tête principal — style TradingView sur une seule ligne sticky.
 *
 * Disposition en trois zones :
 *   - Gauche : tiroir mobile (< 2lg) + logotype ZENKUU.
 *   - Centre : barre de recherche pilule (Ctrl+K) suivie des menus de navigation.
 *   - Droite : sélecteur langue/devise (Globe + code), icône profil/réglages et CTA.
 */
export function NavBar({
  accountsEnabled,
  socialProviders,
}: {
  accountsEnabled: boolean
  socialProviders: readonly string[]
}) {
  const fr = useContent()
  const t = usePhrase()

  const [menuOuvert, setMenuOuvert] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [authMode, setAuthMode] = useState<AuthMode | null>(null)
  const [preferenceTab, setPreferenceTab] = useState<PreferenceTab | null>(null)

  const openSearch = useCallback(() => setSearchOpen(true), [])
  const closeSearch = useCallback(() => setSearchOpen(false), [])
  const closePreference = useCallback(() => setPreferenceTab(null), [])

  return (
    <>
      <header
        data-site-header
        className="sticky top-0 z-40 border-b border-border-subtle/80 bg-canvas/90 backdrop-blur-md transition-colors"
      >
        <div className="mx-auto flex h-14 w-full max-w-[1680px] items-center justify-between gap-2 px-3 sm:px-5 2lg:h-16 2lg:px-6">
          {/* ── GAUCHE : tiroir mobile + marque ───────────────────────────── */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <MobileNav open={menuOuvert} onOpenChange={setMenuOuvert} />

            <Link
              href="/"
              className="flex min-h-11 shrink-0 items-center text-ink transition-opacity hover:opacity-80"
              aria-label={`${fr.site.name} — ${fr.site.tagline}`}
            >
              <ZenkuuWordmark className="h-5 w-auto shrink-0 sm:h-6" />
            </Link>
          </div>

          {/* ── CENTRE : recherche pilule TradingView + menus centrés ─────── */}
          <div className="hidden min-w-0 flex-1 items-center justify-center gap-2 2lg:flex xl:gap-3">
            <HeaderSearch onOpenOverlay={openSearch} />
            <NavMenus menus={NAV_MENUS} />
          </div>

          {/* ── DROITE : recherche mobile, paramètres RootData, Log In / Sign Up CoinGecko */}
          <div className="relative flex shrink-0 items-center justify-end gap-1.5 sm:gap-2">
            <span className="2lg:hidden">
              <IconButton
                variant="ghost"
                onClick={openSearch}
                label={t('Rechercher')}
                tooltip={false}
                icon={Search}
              />
            </span>

            <HeaderSettingsMenu onOpenPreference={setPreferenceTab} />

            <ThemeSync />

            <AccountControl available={accountsEnabled} onOpenAuth={setAuthMode} />
          </div>
        </div>
      </header>

      {searchOpen ? <SearchOverlay open={searchOpen} onClose={closeSearch} /> : null}

      {preferenceTab !== null ? (
        <PreferenceOverlay
          tab={preferenceTab}
          onTabChange={setPreferenceTab}
          onClose={closePreference}
        />
      ) : null}

      {authMode !== null ? (
        <AuthDialog
          open={authMode !== null}
          mode={authMode}
          onClose={() => setAuthMode(null)}
          socialProviders={socialProviders}
        />
      ) : null}

      <MobileTabBar onOpenMenu={() => setMenuOuvert(true)} />
    </>
  )
}
