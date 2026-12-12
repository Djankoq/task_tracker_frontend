import { positiveId } from './listParams'

export function nonNegativeInteger(value: string | null): number | undefined {
  return value && /^0+$/.test(value) ? 0 : positiveId(value)
}

export function calendarDate(value: string): string | undefined {
  if (!/^(?!0000)\d{4}-\d{2}-\d{2}$/.test(value)) return undefined
  const date = new Date(value + 'T00:00:00Z')
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value) return undefined
  return value
}

export function deadlineBound(value: string | null, edge: 'from' | 'to'): string | undefined {
  if (!value) return undefined
  const date = calendarDate(value)
  if (date) return date + (edge === 'from' ? 'T00:00:00Z' : 'T23:59:59.999999Z')
  // Existing links may use an exact timestamp instead of a calendar day.
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,6})?)?(Z|[+-]\d{2}:\d{2})$/i.test(value)
    && calendarDate(value.slice(0, 10)) && Number.isFinite(Date.parse(value))) return value
  return undefined
}

export function withFilters(params: URLSearchParams, changes: Record<string, string>): URLSearchParams {
  const next = new URLSearchParams(params)
  for (const [name, value] of Object.entries(changes)) {
    if (value) next.set(name, value)
    else next.delete(name)
  }
  if (next.toString() !== params.toString()) next.set('page', '1')
  return next
}
