import type { TaskPriority } from '../types'
import { apiClient } from './client'

export type Period = 'week' | 'month'
export type ReportDates = { date_from: string; date_to: string }
export type ReportFormat = 'csv' | 'excel'
export type TaskCounts = { total_tasks: number; completed_tasks: number; overdue_tasks: number }
export type DeadlinePoint = TaskCounts & { day: string }
export type PriorityCounts = TaskCounts & { priority: TaskPriority }
const analyticsPath = '/reports/analytics/tasks-by-priority'

async function download(path: string, name: string, params?: ReportDates) {
  const { data } = await apiClient.get<Blob>(path, { params, responseType: 'blob' })
  const url = URL.createObjectURL(data)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export const reportsApi = {
  async dashboard(period: Period, signal: AbortSignal) {
    const config = { params: { period }, signal }
    const [summary, chart] = await Promise.all([
      apiClient.get<TaskCounts & ReportDates>('/reports/dashboard/kpi', config),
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
