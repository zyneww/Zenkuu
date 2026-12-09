import { Suspense } from 'react'

import { CACHE_TTL_SECONDS, getCryptoGlobalStats, getNews } from '@zenkuu/data'

import { AssetLiveRefresh } from '@/components/asset/AssetLiveRefresh'
import { CryptoBoard } from '@/components/home/CryptoBoard'
import { HomeNewsGrid } from '@/components/home/HomeNewsGrid'
import { NewsSidebar } from '@/components/home/NewsSidebar'
import { RootDataCockpit } from '@/components/home/RootDataCockpit'
import { Skeleton } from '@/components/ui/skeleton'
import { getContent } from '@/lib/content'

export const revalidate = 180
const _ttlGuard: typeof revalidate = CACHE_TTL_SECONDS
void _ttlGuard

export async function generateMetadata() {
  const fr = await getContent()
  return {
    title: { absolute: `${fr.site.name} | ${fr.pages.home}` },
  }
}

export default function HomePage() {
  // Démarre les requêtes en parallèle sans bloquer le premier octet HTML (streaming Suspense).
  const globalsPromise = getCryptoGlobalStats('eur')
  const newsPromise = getNews(14)

  return (
    <div data-sidebar-page className="flex items-stretch overflow-x-clip">
      <div className="flex min-w-0 flex-1 flex-col gap-7 2lg:px-[15px] cg-wide:px-4">
        <AssetLiveRefresh />

        <Suspense fallback={<CockpitSkeleton />}>
          <CockpitSection globalsPromise={globalsPromise} />
        </Suspense>

        <Suspense fallback={<BoardSkeleton />}>
          <div className="border-t border-border-subtle pt-6">
            <CryptoBoard />
          </div>
        </Suspense>

        <Suspense fallback={<Skeleton className="h-[240px] rounded-xl bg-surface-muted" />}>
          <NewsGridSection newsPromise={newsPromise} />
        </Suspense>
      </div>

      <Suspense fallback={<div className="hidden w-12 shrink-0 border-l border-border-subtle 2lg:block cg-wide:w-[288px]" />}>
        <NewsSidebarSection newsPromise={newsPromise} />
      </Suspense>
    </div>
  )
}

async function CockpitSection({
  globalsPromise,
}: {
  globalsPromise: ReturnType<typeof getCryptoGlobalStats>
}) {
  const globals = await globalsPromise
  return <RootDataCockpit globals={globals} />
}

async function NewsGridSection({
  newsPromise,
}: {
  newsPromise: ReturnType<typeof getNews>
}) {
  const news = await newsPromise
  return <HomeNewsGrid news={news} />
}

async function NewsSidebarSection({
  newsPromise,
}: {
  newsPromise: ReturnType<typeof getNews>
}) {
  const news = await newsPromise
  return <NewsSidebar news={news} />
}

function CockpitSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-hidden="true">
      <Skeleton className="h-14 w-96 max-w-full rounded-lg bg-surface-muted" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Skeleton className="h-24 rounded-xl bg-surface-muted" />
        <Skeleton className="h-24 rounded-xl bg-surface-muted" />
        <Skeleton className="h-24 rounded-xl bg-surface-muted" />
        <Skeleton className="h-24 rounded-xl bg-surface-muted" />
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Skeleton className="h-[290px] rounded-xl bg-surface-muted" />
        <Skeleton className="h-[290px] rounded-xl bg-surface-muted" />
        <Skeleton className="h-[290px] rounded-xl bg-surface-muted" />
      </div>
    </div>
  )
}

function BoardSkeleton() {
  return (
    <div className="flex flex-col gap-3" aria-hidden="true">
      <Skeleton className="h-5 w-48 rounded-control bg-surface-muted" />
      <Skeleton className="h-[720px] rounded-panel border border-border-subtle bg-surface-muted" />
    </div>
  )
}
