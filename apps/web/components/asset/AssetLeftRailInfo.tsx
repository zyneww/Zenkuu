import type { ComponentType } from 'react'
import { Code, Compass, FileText, Globe, MessageCircle, Users } from 'lucide-react'

import type { AssetClass, AssetDetail, AssetProfile } from '@zenkuu/data'
import { getCategories } from '@zenkuu/data'

import { DiscordGlyph, RedditGlyph, TelegramGlyph, XGlyph } from '@/components/BrandIcons'
import { Link } from '@/i18n/navigation'
import { getPhrase } from '@/lib/content'

type LinkIcon = ComponentType<{ className?: string }>

const SOCIAL_ICONS: Record<string, LinkIcon> = {
  Telegram: TelegramGlyph,
  Reddit: RedditGlyph,
  Discord: DiscordGlyph,
  X: XGlyph,
  Forum: Users,
}

function hostLabel(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

function normalizeLabel(value: string): string {
  return value.trim().toLowerCase()
}

/**
 * Bloc « Info / Details » dans la colonne gauche CoinGecko, habillé façon RootData :
 * résumé court, pastilles de catégories/écosystèmes, et liens officiels en pilules sombres.
 */
export async function AssetLeftRailInfo({
  asset,
  assetClass,
  profile,
  summary,
}: {
  asset: AssetDetail
  assetClass: AssetClass
  profile: AssetProfile | null
  summary: string | null
}) {
  const t = await getPhrase()

  const categories = (asset.categories ?? []).slice(0, 6)
  const catalogue = categories.length > 0 ? await getCategories() : null
  const categoryIds = new Map<string, string>()
  if (catalogue?.ok) {
    for (const entry of catalogue.data) categoryIds.set(normalizeLabel(entry.name), entry.id)
  }

  const links: { key: string; href: string; label: string; icon: LinkIcon }[] = []

  if (asset.homepageUrl) {
    links.push({
      key: 'site',
      href: asset.homepageUrl,
      label: hostLabel(asset.homepageUrl),
      icon: Globe,
    })
  } else if (profile?.website) {
    links.push({
      key: 'profile-site',
      href: profile.website,
      label: hostLabel(profile.website),
      icon: Globe,
    })
  }

  for (const [label, href] of Object.entries(asset.communityUrls ?? {})) {
    links.push({ key: `social-${label}`, href, label, icon: SOCIAL_ICONS[label] ?? MessageCircle })
  }

  for (const [index, href] of (asset.explorerUrls ?? []).slice(0, 2).entries()) {
    links.push({
      key: `explorer-${index}`,
      href,
      label: hostLabel(href),
      icon: Compass,
    })
  }

  if (asset.sourceCodeUrl) {
    links.push({ key: 'code', href: asset.sourceCodeUrl, label: 'GitHub', icon: Code })
  }

  if (asset.whitepaperUrl) {
    links.push({ key: 'whitepaper', href: asset.whitepaperUrl, label: t('Livre blanc'), icon: FileText })
  }

  const metaRows: { label: string; value: string }[] = []
  if (asset.exchange ?? profile?.exchangeName) {
    metaRows.push({ label: t('Place'), value: (asset.exchange ?? profile?.exchangeName) as string })
  }
  if (profile?.sector) metaRows.push({ label: t('Secteur'), value: profile.sector })
  if (profile?.industry) metaRows.push({ label: t('Industrie'), value: profile.industry })
  if (profile?.country) {
    metaRows.push({
      label: t('Localisation'),
      value: profile.city ? `${profile.city}, ${profile.country}` : profile.country,
    })
  }
  if (profile?.family) metaRows.push({ label: t('Émetteur'), value: profile.family })
  if (assetClass === 'crypto' && asset.developer?.stars !== undefined) {
    metaRows.push({ label: 'GitHub Stars', value: asset.developer.stars.toLocaleString('fr-FR') })
  }
  if (assetClass === 'crypto' && asset.community?.twitterFollowers !== undefined) {
    metaRows.push({
      label: 'Abonnés X',
      value: asset.community.twitterFollowers.toLocaleString('fr-FR'),
    })
  }

  if (!summary && links.length === 0 && categories.length === 0 && metaRows.length === 0) {
    return null
  }

  return (
    <section
      aria-label={t('Informations')}
      className="space-y-3 border-t border-border-subtle pt-4"
    >
      <h2 className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
        {t('Détails')}
      </h2>

      {summary ? (
        <p className="line-clamp-4 text-xs leading-relaxed text-ink-secondary">{summary}</p>
      ) : null}

      {categories.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {categories.map((category) => {
            const catId = categoryIds.get(normalizeLabel(category))
            const pillClass =
              'rounded-control border border-border-subtle bg-surface-muted px-2 py-0.5 text-[11px] font-medium text-ink-secondary'
            return catId ? (
              <Link
                key={category}
                href={{ pathname: '/categories/[id]', params: { id: catId } }}
                className={`${pillClass} transition-colors hover:border-[var(--rd-accent)] hover:text-ink`}
              >
                {category}
              </Link>
            ) : (
              <span key={category} className={pillClass}>
                {category}
              </span>
            )
          })}
        </div>
      ) : null}

      {metaRows.length > 0 ? (
        <dl className="divide-y divide-border-subtle/70 text-xs">
          {metaRows.map((row) => (
            <div key={row.label} className="flex items-center justify-between gap-2 py-2">
              <dt className="text-ink-muted">{row.label}</dt>
              <dd className="truncate font-medium text-ink">{row.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}

      {links.length > 0 ? (
        <div className="space-y-2 pt-1">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
            {t('Liens officiels')}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {links.map((link) => {
              const Icon = link.icon
              return (
                <a
                  key={link.key}
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="inline-flex items-center gap-1.5 rounded-control border border-border-subtle bg-surface-muted px-2.5 py-1 text-xs font-medium text-ink transition-colors hover:border-[var(--rd-accent)] hover:text-[var(--rd-accent)]"
                >
                  <Icon className="size-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
                  <span className="max-w-[10rem] truncate">{link.label}</span>
                </a>
              )
            })}
          </div>
        </div>
      ) : null}
    </section>
  )
}
