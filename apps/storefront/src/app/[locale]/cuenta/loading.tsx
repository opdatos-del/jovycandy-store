import { LoadingBlock } from "@/components/ui/primitives"

export default function AccountLoading() {
  return (
    <div className="grid gap-4">
      <LoadingBlock label="Cargando tu cuenta…" />
      <LoadingBlock label="Cargando tu cuenta…" />
    </div>
  )
}
