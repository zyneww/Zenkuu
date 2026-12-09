'use client'

import { Search, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslations } from 'next-intl'

import { IconButton } from '@/components/ui/IconButton'
import { Command, CommandInput, CommandList } from '@/components/ui/command'
import { SearchShortcuts } from '@/components/search/SearchShortcuts'
import { Popover, PopoverAnchor, PopoverContent } from '@/components/ui/popover'
import { useContent, usePhrase } from '@/components/locale/ContentProvider'
import { SearchResults } from '@/components/search/SearchResults'
import { SearchScopes, useSearchScopes } from '@/components/search/SearchScopes'
import { SearchShortcutLinks } from '@/components/search/SearchShortcutLinks'
import { useAssetSearch } from '@/components/search/useAssetSearch'
import { cn } from '@/lib/utils'

/**
 * Champ de recherche pilule centré dans le header — fidèle au style TradingView.
 *
 * Affiche « Chercher (Ctrl+K) » dans une pilule arrondie et déplie le panneau
 * interactif de résultats cmdk au focus ou à la saisie.
 */
export function HeaderSearch({ onOpenOverlay }: { onOpenOverlay: () => void }) {
  const t = useTranslations('search')
  const phrase = usePhrase()
  const fr = useContent()

  const [focused, setFocused] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const search = useAssetSearch({ active: focused })
  const portee = useSearchScopes(search.found)

  const close = useCallback(() => {
    setFocused(false)
    search.reset()
  }, [search])

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const isShortcut = (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k'

      let isSlash = false
      if (event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey) {
        const target = event.target as HTMLElement | null
        const tag = target?.tagName
        isSlash =
          tag !== 'INPUT' &&
          tag !== 'TEXTAREA' &&
          tag !== 'SELECT' &&
          !target?.isContentEditable
      }

      if (!isShortcut && !isSlash) return

      event.preventDefault()

      if (inputRef.current && inputRef.current.offsetParent !== null) {
        inputRef.current.focus()
        inputRef.current.select()
      } else {
        onOpenOverlay()
      }
    }

    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [onOpenOverlay])

  return (
    <div className="relative shrink-0">
      <Command shouldFilter={false} className="bg-transparent">
        <Popover
          open={focused}
          onOpenChange={(next) => {
            if (!next) close()
          }}
        >
          <PopoverAnchor asChild>
            <div
              className={cn(
                'flex h-9 w-44 items-center gap-2 rounded-full border bg-surface-muted/85 pl-3.5 pr-2.5 transition-all duration-150 xl:w-52',
                focused
                  ? 'w-56 border-ink/40 bg-surface shadow-sm xl:w-64'
                  : 'border-border-subtle/80 hover:border-ink/25 hover:bg-surface-hover',
              )}
            >
              <Search className="h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden="true" />

              <CommandInput
                ref={inputRef}
                value={search.query}
                onValueChange={search.setQuery}
                onFocus={() => setFocused(true)}
                onKeyDown={(event) => {
                  if (event.key !== 'Escape') return
                  close()
                  inputRef.current?.blur()
                }}
                placeholder={`${phrase('Chercher')} (Ctrl+K)`}
                aria-label={fr.search.title || t('open')}
                autoComplete="off"
                spellCheck={false}
                hideIcon
                wrapperClassName="h-auto flex-1 border-0 p-0"
                className="h-auto w-full py-0 text-[13px] font-medium text-ink placeholder:text-ink-muted/80"
              />

              {search.query ? (
                <IconButton
                  size="icon-xs"
                  variant="ghost"
                  label={fr.search.close}
                  tooltip={false}
                  icon={X}
                  onClick={() => {
                    search.reset()
                    inputRef.current?.focus()
                  }}
                />
              ) : null}
            </div>
          </PopoverAnchor>

          <PopoverContent
            align="start"
            sideOffset={10}
            onOpenAutoFocus={(event) => event.preventDefault()}
            className="w-[25rem] max-w-[calc(100vw-1.5rem)] rounded-xl border-border-subtle bg-overlay p-1.5 shadow-overlay"
          >
            <SearchScopes
              scopes={portee.scopes}
              active={portee.active}
              onSelect={portee.setScope}
              counts={portee.counts}
            />

            {search.showTrending ? <SearchShortcutLinks onNavigate={close} /> : null}
            <CommandList className="max-h-[min(360px,46vh)] overscroll-contain">
              <SearchResults search={search} scope={portee.active} onNavigate={close} />
            </CommandList>

            <SearchShortcuts
              strings={{
                navigate: fr.search.keyNavigate,
                cancel: fr.search.keyCancel,
                open: fr.search.keyOpen,
              }}
            />
          </PopoverContent>
        </Popover>
      </Command>
    </div>
  )
}
