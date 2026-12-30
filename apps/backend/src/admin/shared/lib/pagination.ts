/**
 * Page numbers with at most two ellipses. Keeping the rule pure makes the
 * numeric paginator deterministic for the consolidated and fixed inboxes.
 */
export function paginationItems(page: number, totalPages: number): Array<number | "ellipsis"> {
  const total = Math.max(1, Math.trunc(totalPages))
  const current = Math.min(Math.max(1, Math.trunc(page)), total)
  if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1)

  const pages = [...new Set([1, total, current - 1, current, current + 1])]
    .filter((value) => value >= 1 && value <= total)
    .sort((left, right) => left - right)

  const items: Array<number | "ellipsis"> = []
  pages.forEach((value, index) => {
    if (index > 0 && value - pages[index - 1] > 1) items.push("ellipsis")
    items.push(value)
  })
  return items
}
