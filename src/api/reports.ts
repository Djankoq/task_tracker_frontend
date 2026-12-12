import type { TaskPriority } from '../types'
import { apiClient, getSessionToken } from './client'

export type Period = 'week' | 'month' | 'year'
export type ReportDates = { date_from: string; date_to: string }
export type ReportFormat = 'csv' | 'excel'
export type TaskCounts = { total_tasks: number; completed_tasks: number; overdue_tasks: number }
export type DeadlinePoint = TaskCounts & { day: string }
export type PriorityCounts = TaskCounts & { priority: TaskPriority }
type DashboardSummary = TaskCounts & ReportDates & { in_progress_tasks: number }
type DashboardData = { summary: DashboardSummary; points: DeadlinePoint[] }
const analyticsPath = '/reports/analytics/tasks-by-priority'
const dashboardCacheMs = 60_000

async function download(path: string, name: string, params?: ReportDates) {
  const { data } = await apiClient.get<Blob>(path, { params, responseType: 'blob' })
  const url = URL.createObjectURL(data)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  document.body.append(link)
  try {
    link.click()
  } finally {
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
}

export const reportsApi = {
  async dashboard(period: Period, signal: AbortSignal): Promise<DashboardData> {
    const config = { params: { period }, signal }
    const [summary, chart] = await Promise.all([
      apiClient.get<DashboardSummary>('/reports/dashboard/kpi', config),
      apiClient.get<DeadlinePoint[]>('/reports/dashboard/deadlines-chart', config),
    ])
    return { summary: summary.data, points: chart.data }
  },
  async byPriority(params: ReportDates, signal: AbortSignal) {
    const { data } = await apiClient.get<PriorityCounts[]>(analyticsPath, { params, signal })
    return data
  },
  exportPriority(format: ReportFormat, params: ReportDates) {
    const extension = format === 'excel' ? 'xlsx' : 'csv'
    return download(`${analyticsPath}/${format}`, `tasks-by-priority.${extension}`, params)
  },
  downloadTask(taskId: number) {
    return download(`/reports/documents/task/${taskId}/pdf`, `task-${taskId}.pdf`)
  },
}

export function createDashboardLoader() {
  let token = getSessionToken()
  const cache = new Map<Period, { data: DashboardData; expiresAt: number }>()

  return async (period: Period, signal: AbortSignal): Promise<DashboardData> => {
    signal.throwIfAborted()
    const currentToken = getSessionToken()
    if (token !== currentToken) {
      cache.clear()
      token = currentToken
    }

    const now = new Date()
    const cached = cache.get(period)
    if (cached && cached.expiresAt > now.getTime() && cached.data.summary.date_to === now.toISOString().slice(0, 10)) {
      return cached.data
    }

    const data = await reportsApi.dashboard(period, signal)
    if (!signal.aborted && currentToken === getSessionToken()) {
      cache.set(period, { data, expiresAt: Date.now() + dashboardCacheMs })
    }
    return data
  }
}
