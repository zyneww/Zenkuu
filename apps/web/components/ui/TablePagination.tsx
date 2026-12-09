'use client'

import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  MoreHorizontal,
} from 'lucide-react'
import { useState } from 'react'

import { usePhrase } from '@/components/locale/ContentProvider'
import { Link, useRouter, type AppHref } from '@/i18n/navigation'
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
} from '@/components/ui/pagination'
import { pageWindow } from '@/components/ui/page-window'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { ROW_CHOICES } from '@/lib/limits'
import { cn } from '@/lib/utils'

type Extent =
  | { total: number; count?: never; hasNext?: never }
  | { total?: never; count: number; hasNext: boolean }

type Nav =
  | { onPageChange: (page: number) => void; hrefFor?: never }
  | { onPageChange?: never; hrefFor: (page: number) => AppHref }
  | { onPageChange?: never; hrefFor?: never }

type TablePaginationProps = Extent &
  Nav & {
    /** Page courante, à partir de 1. */
    page: number
    perPage: number
    /** Nom de ce qui est compté, au singulier. */
    unit?: string
    perPageChoices?: readonly number[]
    onPerPageChange?: (perPage: number) => void
  }

/**
 * Barre de pagination unifiée du site — style Chakra UI v3, centrée horizontalement :
 *   - Gauche : compteur tabulaire discret.
 *   - Centre : boutons Chakra UI (`prev`, numéros avec état `[data-selected]` net, ellipse, `next`).
 *   - Droite : sélecteur de lignes par page + saut rapide.
 */
export function TablePagination({
  page,
  perPage,
  total,
  count,
  hasNext,
  unit = 'résultat',
  onPageChange,
  hrefFor,
  onPerPageChange,
  perPageChoices = ROW_CHOICES,
}: TablePaginationProps) {
  const t = usePhrase()
  const known = typeof total === 'number'

  const shown = known ? total : (count as number)
  const first = shown === 0 ? 0 : (page - 1) * perPage + 1
  const last = known ? Math.min(page * perPage, total) : first + shown - 1

  const pageCount = known ? Math.max(1, Math.ceil(total / perPage)) : 0
  const entries: (number | null)[] = known
    ? pageWindow(page, pageCount)
    : [page > 1 ? page - 1 : null, page, hasNext ? page + 1 : null].filter(
        (entry): entry is number => entry !== null,
      )

  const atStart = page <= 1
  const atEnd = known ? page >= pageCount : !hasNext
  const navigable = entries.length > 1 || !atEnd || !atStart

  const rowsUseful =
    onPerPageChange !== undefined && (!known || total > Math.min(...perPageChoices))
  const canQuickJump =
    known && pageCount > 1 && (onPageChange !== undefined || hrefFor !== undefined)

  return (
    <div
      data-chakra-pagination=""
      className="grid grid-cols-1 items-center gap-3 border-t border-border-subtle pt-5 text-[13px] md:grid-cols-[1fr_auto_1fr]"
    >
      {/* Gauche : compteur */}
      <p className="tabular text-center text-xs text-ink-muted md:justify-self-start md:text-left">
        {counterText({ known, total, first, last, unit, singlePage: !navigable, t })}
      </p>

      {/* Centre : pagination Chakra UI v3 */}
      <div className="flex items-center justify-center md:justify-self-center">
        {navigable ? (
          <Pagination className="mx-0 w-auto">
            <PaginationContent className="gap-1">
              <PaginationItem>
                <Step
                  label={t('Page précédente')}
                  target={page - 1}
                  disabled={atStart}
                  onPageChange={onPageChange}
                  hrefFor={hrefFor}
                  kind="trigger"
                >
                  <ChevronLeft className="size-4" aria-hidden="true" />
                </Step>
              </PaginationItem>

              {entries.map((entry, index) =>
                entry === null ? (
                  <PaginationItem key={`gap-${index}`}>
                    <JumpEllipsis
                      direction={index === 1 ? 'prev' : 'next'}
                      target={
                        index === 1
                          ? Math.max(1, page - 5)
                          : Math.min(pageCount, page + 5)
                      }
                      onPageChange={onPageChange}
                      hrefFor={hrefFor}
                    />
                  </PaginationItem>
                ) : entry === page ? (
                  <PaginationItem key={entry}>
                    <span
                      aria-current="page"
                      data-slot="pagination-link"
                      data-active="true"
                      data-selected=""
                      className="tabular inline-flex h-9 min-w-9 select-none items-center justify-center rounded-md bg-ink px-2 text-[13px] font-semibold text-canvas shadow-xs"
                    >
                      {entry}
                    </span>
                  </PaginationItem>
                ) : (
                  <PaginationItem key={entry}>
                    <Step
                      label={`${t('Page')} ${entry}`}
                      target={entry}
                      disabled={false}
                      onPageChange={onPageChange}
                      hrefFor={hrefFor}
                    >
                      {entry}
                    </Step>
                  </PaginationItem>
                ),
              )}

              <PaginationItem>
                <Step
                  label={t('Page suivante')}
                  target={page + 1}
                  disabled={atEnd}
                  onPageChange={onPageChange}
                  hrefFor={hrefFor}
                  kind="trigger"
                >
                  <ChevronRight className="size-4" aria-hidden="true" />
                </Step>
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        ) : null}
      </div>

      {/* Droite : lignes par page + saut rapide */}
      <div className="flex flex-wrap items-center justify-center gap-2 md:justify-self-end md:justify-end">
        {rowsUseful && onPerPageChange ? (
          <RowsPerPage
            perPage={perPage}
            onPerPageChange={onPerPageChange}
            perPageChoices={perPageChoices}
          />
        ) : null}

        {canQuickJump ? (
          <QuickJumper
            page={page}
            pageCount={pageCount}
            onPageChange={onPageChange}
            hrefFor={hrefFor}
          />
        ) : null}
      </div>
    </div>
  )
}

function RowsPerPage({
  perPage,
  onPerPageChange,
  perPageChoices = ROW_CHOICES,
  className = '',
}: {
  perPage: number
  onPerPageChange: (perPage: number) => void
  perPageChoices?: readonly number[]
  className?: string
}) {
  const t = usePhrase()

  return (
    <div className={`flex items-center ${className}`}>
      <Select value={String(perPage)} onValueChange={(next) => onPerPageChange(Number(next))}>
        <SelectTrigger
          size="sm"
          aria-label={t('Lignes par page')}
          className="tabular h-9 w-max rounded-md border-border-subtle bg-surface px-2.5 text-xs font-medium text-ink shadow-none transition-colors hover:bg-surface-hover"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent align="end">
          {perPageChoices.map((choice) => (
            <SelectItem key={choice} value={String(choice)} className="tabular text-xs">
              {choice} / page
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

function JumpEllipsis({
  direction,
  target,
  onPageChange,
  hrefFor,
}: {
  direction: 'prev' | 'next'
  target: number
  onPageChange?: ((page: number) => void) | undefined
  hrefFor?: ((page: number) => AppHref) | undefined
}) {
  const t = usePhrase()
  const label =
    direction === 'prev'
      ? `${t('Page')} ${target} (−5)`
      : `${t('Page')} ${target} (+5)`

  const shared =
    'group relative inline-flex h-9 min-w-9 items-center justify-center rounded-md border border-transparent bg-transparent text-ink-muted shadow-none transition-colors hover:bg-surface-hover hover:text-ink'

  const content = (
    <>
      <MoreHorizontal
        className="size-4 transition-opacity group-hover:opacity-0 group-focus-visible:opacity-0"
        aria-hidden="true"
      />
      {direction === 'prev' ? (
        <ChevronsLeft
          className="absolute size-4 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
          aria-hidden="true"
        />
      ) : (
        <ChevronsRight
          className="absolute size-4 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
          aria-hidden="true"
        />
      )}
    </>
  )

  if (hrefFor) {
    return (
      <PaginationLink asChild size="icon" className={shared}>
        <Link href={hrefFor(target)} aria-label={label} title={label}>
          {content}
        </Link>
      </PaginationLink>
    )
  }

  return (
    <PaginationLink asChild size="icon" className={shared}>
      <button type="button" onClick={() => onPageChange?.(target)} aria-label={label} title={label}>
        {content}
      </button>
    </PaginationLink>
  )
}

function QuickJumper({
  page,
  pageCount,
  onPageChange,
  hrefFor,
}: {
  page: number
  pageCount: number
  onPageChange?: ((page: number) => void) | undefined
  hrefFor?: ((page: number) => AppHref) | undefined
}) {
  const t = usePhrase()
  const router = useRouter()
  const [draft, setDraft] = useState('')

  const commit = () => {
    const trimmed = draft.trim()
    setDraft('')
    if (!trimmed) return
    const parsed = Number.parseInt(trimmed, 10)
    if (!Number.isFinite(parsed)) return
    const target = Math.min(pageCount, Math.max(1, parsed))
    if (target === page) return
    if (onPageChange) {
      onPageChange(target)
    } else if (hrefFor) {
      router.push(hrefFor(target))
    }
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        commit()
      }}
      className="flex items-center gap-1.5 text-xs text-ink-muted"
    >
      <span>{t('Aller à')}</span>
      <input
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        value={draft}
        onChange={(event) => setDraft(event.target.value.replace(/[^0-9]/g, ''))}
        onBlur={commit}
        aria-label={t('Aller à la page')}
        className="tabular h-9 w-12 rounded-md border border-border-subtle bg-surface px-2 text-center text-xs font-medium text-ink outline-none transition-colors hover:border-ink-muted/60 focus:border-ink"
      />
    </form>
  )
}

const UNITS = [
  'actif',
  'article',
  'chaîne',
  'cotation',
  'ligne',
  'paire',
  'place',
  'pool',
  'protocole',
  'résultat',
  'secteur',
  'société',
] as const

function counterText({
  known,
  total,
  first,
  last,
  unit,
  singlePage,
  t,
}: {
  known: boolean
  total: number | undefined
  first: number
  last: number
  unit: string
  singlePage: boolean
  t: (text: string) => string
}): string {
  const counted = (UNITS as readonly string[]).includes(unit) ? unit : 'résultat'
  const fill = (text: string) =>
    text
      .replace('{first}', String(first))
      .replace('{last}', String(last))
      .replace('{count}', String(total))

  if (!known) return fill(t(`${capitalise(counted)}s {first} à {last}`))

  const count = total as number
  if (singlePage) {
    return fill(t(count > 1 ? `{count} ${counted}s` : `{count} ${counted}`))
  }

  return fill(t(`Affichage de {first} à {last} sur {count} ${counted}s`))
}

function capitalise(word: string): string {
  return `${word.charAt(0).toUpperCase()}${word.slice(1)}`
}

function Step({
  label,
  target,
  disabled,
  onPageChange,
  hrefFor,
  kind = 'item',
  children,
}: {
  label: string
  target: number
  disabled: boolean
  onPageChange?: ((page: number) => void) | undefined
  hrefFor?: ((page: number) => AppHref) | undefined
  kind?: 'item' | 'trigger'
  children: React.ReactNode
}) {
  // Style Chakra UI v3 : boutons ghost nets 36×36, rayon 6px, survol doux, focus net.
  const shared = cn(
    'tabular inline-flex h-9 min-w-9 items-center justify-center rounded-md border border-transparent bg-transparent px-2 text-[13px] font-medium shadow-none transition-colors hover:bg-surface-hover hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40',
    kind === 'trigger' ? 'text-ink-secondary' : 'text-ink',
  )

  if (disabled) {
    return (
      <PaginationLink
        asChild
        size="icon"
        className={cn(shared, 'pointer-events-none bg-transparent opacity-35')}
      >
        <span aria-hidden="true">{children}</span>
      </PaginationLink>
    )
  }

  if (hrefFor) {
    return (
      <PaginationLink asChild size="icon" className={shared}>
        <Link href={hrefFor(target)} aria-label={label}>
          {children}
        </Link>
      </PaginationLink>
    )
  }

  return (
    <PaginationLink asChild size="icon" className={shared}>
      <button type="button" onClick={() => onPageChange?.(target)} aria-label={label}>
        {children}
      </button>
    </PaginationLink>
  )
}
