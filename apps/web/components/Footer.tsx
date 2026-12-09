import { ArrowUpRight } from 'lucide-react'

import { ZenkuuMark, ZenkuuWordmark } from '@/components/BrandMark'
import { FooterBackToTop } from '@/components/FooterBackToTop'
import {
  DATA_SOURCES,
  FOOTER_COLUMNS,
  LEGAL_LINKS,
  SOCIAL_LINKS,
  UTILITY_LINKS,
} from '@/content/footer'
import { Link } from '@/i18n/navigation'
import { getContent, getPhrase } from '@/lib/content'

/**
 * Pied de page ZENKUU — architecture 4 étages inspirée du Helsinki Design System (HDS) :
 *   1. Navigation : identité du service + 4 colonnes thématiques équilibrées.
 *   2. Utility    : raccourcis d'assistance, lien social et bouton « Haut de page ↑ ».
 *   3. Custom     : transparence des sources de données + avertissement lecture seule.
 *   4. Base       : socle marque, droits d'auteur, attribution CoinGecko et liens légaux.
 */
export async function Footer() {
  const fr = await getContent()
  const t = await getPhrase()
  const year = new Date().getFullYear()

  return (
    <footer
      data-hds-footer=""
      className="mt-14 border-t border-border-subtle bg-surface/60 pb-[64px] text-ink transition-colors sm:pb-0"
    >
      {/* ── ÉTAGE 1 : HDS NAVIGATION ──────────────────────────────────────── */}
      <div className="shell-footer py-10 lg:py-12">
        <div className="mb-8 flex flex-col gap-3 border-b border-border-subtle pb-7 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <Link
              href="/"
              className="inline-flex items-center text-ink transition-opacity hover:opacity-80"
              aria-label={fr.site.name}
            >
              <ZenkuuWordmark className="h-5 w-auto sm:h-6" />
            </Link>
            <p className="max-w-xl text-sm leading-relaxed text-ink-muted">
              {fr.site.description}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-x-8 gap-y-9 md:grid-cols-4 lg:gap-x-12">
          {FOOTER_COLUMNS.map((column) => (
            <nav key={column.label} aria-label={t(column.label)} className="flex flex-col gap-3.5">
              <h2 className="text-[13px] font-semibold tracking-tight text-ink">
                {t(column.label)}
              </h2>
              <ul className="flex flex-col gap-2.5">
                {column.links.map((link) => (
                  <li key={link.label}>
                    {link.external ? (
                      <a
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[13.5px] leading-snug text-ink-muted transition-colors hover:text-ink hover:underline underline-offset-4"
                      >
                        <span>{t(link.label)}</span>
                        <ArrowUpRight className="size-3 shrink-0 opacity-60" aria-hidden="true" />
                      </a>
                    ) : (
                      <Link
                        href={link.href}
                        className="inline-block text-[13.5px] leading-snug text-ink-muted transition-colors hover:text-ink hover:underline underline-offset-4"
                      >
                        {t(link.label)}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </div>

      {/* ── ÉTAGE 2 : HDS UTILITY (liens rapides, social, Haut de page) ───── */}
      <div className="border-t border-border-subtle">
        <div className="shell-footer flex flex-col gap-4 py-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2.5">
            {UTILITY_LINKS.map((link) =>
              link.external ? (
                <a
                  key={link.label}
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[13px] font-medium text-ink-secondary transition-colors hover:text-ink hover:underline underline-offset-4"
                >
                  {t(link.label)}
                </a>
              ) : (
                <Link
                  key={link.label}
                  href={link.href}
                  className="text-[13px] font-medium text-ink-secondary transition-colors hover:text-ink hover:underline underline-offset-4"
                >
                  {t(link.label)}
                </Link>
              ),
            )}

            {SOCIAL_LINKS.length > 0 ? (
              <div className="flex items-center gap-3 border-l border-border-subtle pl-5">
                {SOCIAL_LINKS.map((social) => {
                  const Icon = social.icon
                  return (
                    <a
                      key={social.label}
                      href={social.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${social.label} (${social.handle})`}
                      className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-secondary transition-colors hover:text-ink"
                    >
                      <Icon className="size-4 shrink-0" />
                      <span>{social.handle}</span>
                    </a>
                  )
                })}
              </div>
            ) : null}
          </div>

          <FooterBackToTop />
        </div>
      </div>

      {/* ── ÉTAGE 3 : HDS CUSTOM (Sources & Mention lecture seule) ────────── */}
      <div className="border-t border-border-subtle">
        <div className="shell-footer flex flex-col gap-3 py-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-ink-secondary">{t('Sources de données')} :</span>
            {DATA_SOURCES.map((source) =>
              source.external ? (
                <a
                  key={source.label}
                  href={source.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-md border border-border-subtle bg-canvas px-2 py-0.5 text-xs font-medium text-ink-muted transition-colors hover:border-ink/25 hover:text-ink"
                >
                  <span>{source.label}</span>
                  <ArrowUpRight className="size-2.5 opacity-60" aria-hidden="true" />
                </a>
              ) : null,
            )}
          </div>

          <p className="max-w-2xl text-xs leading-relaxed text-ink-muted lg:text-right">
            {fr.footer.disclaimer}
          </p>
        </div>
      </div>

      {/* ── ÉTAGE 4 : HDS BASE (Socle légal, droits & attribution) ────────── */}
      <div className="border-t border-border-subtle bg-surface-muted/50">
        <div className="shell-footer flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between sm:pr-14">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-ink-muted">
            <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
              <ZenkuuMark className="size-4" />
              {t('ZENKUU © {annee}').replace('{annee}', String(year))}
            </span>
            <span aria-hidden="true">·</span>
            <a
              href="https://www.coingecko.com"
              target="_blank"
              rel="noopener noreferrer"
              className="transition-colors hover:text-ink hover:underline underline-offset-4"
            >
              {fr.footer.poweredByCoinGecko}
            </a>
          </div>

          <ul className="flex flex-wrap items-center gap-x-5 gap-y-1">
            {LEGAL_LINKS.map((link) => (
              <li key={link.label}>
                {link.external ? (
                  <a
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-medium text-ink-muted transition-colors hover:text-ink hover:underline underline-offset-4"
                  >
                    {t(link.label)}
                  </a>
                ) : (
                  <Link
                    href={link.href}
                    className="text-xs font-medium text-ink-muted transition-colors hover:text-ink hover:underline underline-offset-4"
                  >
                    {t(link.label)}
                  </Link>
                )}
              </li>
            ))}
            <li>
              <Link
                href="/a-propos"
                className="text-xs font-medium text-ink-muted transition-colors hover:text-ink hover:underline underline-offset-4"
              >
                {t('À propos')}
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  )
}
