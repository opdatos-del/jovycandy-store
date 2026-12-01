import { Skeleton } from "@/components/ui/primitives"

export default function AccountLoading() {
  return (
    <main className="bg-jovy-cream pb-16 pt-24 sm:pt-28" aria-busy="true">
      <span className="sr-only">Cargando tu cuenta…</span>
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
          <Skeleton className="h-12 w-full lg:h-64" />
          <div className="grid gap-4">
            <Skeleton className="h-8 w-56 max-w-full" />
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <Skeleton key={index} className="h-[74px] w-full" />
              ))}
            </div>
            <Skeleton className="h-44 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        </div>
      </div>
    </main>
  )
}
