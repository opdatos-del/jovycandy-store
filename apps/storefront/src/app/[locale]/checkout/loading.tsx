import { Skeleton } from "@/components/ui/skeleton"

export default function CheckoutLoading() {
  return (
    <main className="min-h-[calc(100svh-6rem)] bg-jovy-cream pb-20 pt-24 sm:pt-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <Skeleton width={220} height={12} />
        <Skeleton className="mt-3" width="min(320px, 100%)" height={40} />
        <Skeleton className="mt-4" width="min(560px, 80%)" height={14} />
        <Skeleton className="mt-6 h-16 w-full" />
        <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
          <Skeleton height={430} />
          <Skeleton height={260} />
        </div>
      </div>
    </main>
  )
}
