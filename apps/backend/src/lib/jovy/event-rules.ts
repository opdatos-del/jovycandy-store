export type EventPublishCandidate = {
  title?: string | null
  title_en?: string | null
  event_type_id?: string | null
  starts_at?: Date | string | null
  ends_at?: Date | string | null
}

/**
 * Publication gate for events. `cancelled` is intentionally not a publishable
 * status: the public API hides it, so publishing it would create a confusing
 * intermediate state. The returned values are field names, never user data.
 */
export function eventPublishIssues(event: EventPublishCandidate) {
  const issues: string[] = []
  if (!event.title || event.title.trim().length < 2) issues.push("título en español")
  if (!event.title_en || event.title_en.trim().length < 2) issues.push("título en inglés")
  if (!event.event_type_id) issues.push("tipo de evento")
  if (!event.starts_at) {
    issues.push("fecha de inicio")
  } else if (event.ends_at && new Date(event.ends_at).getTime() <= new Date(event.starts_at).getTime()) {
    issues.push("rango de fechas coherente")
  }
  return issues
}
