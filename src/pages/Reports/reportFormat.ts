import type { ReportDates } from '../../api/reports'

const numberFormat = new Intl.NumberFormat('ru-RU')
const dayFormat = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', timeZone: 'UTC' })
const dateFormat = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium', timeZone: 'UTC' })

export const formatReportNumber = (value: number) => numberFormat.format(value)
export const formatReportDay = (value: string) => dayFormat.format(new Date(value))
export const formatReportDate = (value: string) => dateFormat.format(new Date(value))

export function recentReportDates(days: number): ReportDates {
  const end = new Date()
  const start = new Date(end)
  start.setUTCDate(start.getUTCDate() - days + 1)
  return { date_from: start.toISOString().slice(0, 10), date_to: end.toISOString().slice(0, 10) }
}

export function sameReportDates(left: ReportDates, right: ReportDates) {
  return left.date_from === right.date_from && left.date_to === right.date_to
}
