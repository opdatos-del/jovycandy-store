export type Orderable = {
  sort_order: number
  created_at?: Date | string | null
  id?: string
}

export function compareOrderable(a: Orderable, b: Orderable) {
  const sortOrder = a.sort_order - b.sort_order
  if (sortOrder !== 0) return sortOrder
  if (a.created_at && b.created_at) {
    const timeA = new Date(a.created_at).getTime()
    const timeB = new Date(b.created_at).getTime()
    if (Number.isFinite(timeA) && Number.isFinite(timeB) && timeA !== timeB) return timeA - timeB
  }
  return (a.id ?? "").localeCompare(b.id ?? "")
}
