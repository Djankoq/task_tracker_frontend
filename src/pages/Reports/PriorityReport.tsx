import { useCallback, useState, type FormEvent } from 'react'
import { reportsApi, type PriorityCounts, type ReportDates, type ReportFormat } from '../../api/reports'
import { Button, Input, Loader, Table, type Column } from '../../components/ui'
import { ErrorState } from '../../components/ui/ErrorState'
import { useQuery } from '../../hooks/useQuery'
import { useReportDownload } from '../../hooks/useReportDownload'
import { priorityLabels } from '../../types/labels'
import layout from '../Pages.module.css'
import { formatReportDate, formatReportNumber, recentReportDates, sameReportDates } from './reportFormat'
import { ReportsNav } from './ReportsNav'
import styles from './TaskReports.module.css'

const columns: Column<PriorityCounts>[] = [
  { key: 'priority', header: 'Приоритет', render: (row) => priorityLabels[row.priority] },
  { key: 'total', header: 'Всего задач', align: 'right', render: (row) => formatReportNumber(row.total_tasks) },
  { key: 'completed', header: 'Выполнено', align: 'right', render: (row) => formatReportNumber(row.completed_tasks) },
  { key: 'overdue', header: 'Просрочено', align: 'right', render: (row) => formatReportNumber(row.overdue_tasks) },
]
const presets = [
  { days: 30, label: 'Последние 30 дней' },
  { days: 365, label: 'Последние 365 дней' },
]

export function PriorityReport() {
  const [dates, setDates] = useState(() => recentReportDates(30))
  const [draft, setDraft] = useState(dates)
  const load = useCallback((signal: AbortSignal) => reportsApi.byPriority(dates, signal), [dates])
  const query = useQuery(load)
  const download = useReportDownload()
  const reversed = Boolean(draft.date_from && draft.date_to && draft.date_from > draft.date_to)
  const changed = !sameReportDates(draft, dates)

  function selectDates(next: ReportDates) {
    setDraft(next)
    if (!sameReportDates(next, dates)) setDates(next)
    else query.refresh()
  }

  function applyDates(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!reversed) selectDates(draft)
  }

  function exportReport(format: ReportFormat) {
    download.start(() => reportsApi.exportPriority(format, dates))
  }
  const canExport = Boolean(query.data) && !changed && !download.downloading
  const rows = query.data?.some((row) => row.total_tasks > 0) ? query.data : []

  return <>
    <ReportsNav />
    <div className={layout.heading}>
      <div><h1>Задачи по приоритетам</h1><p className={layout.subtitle}>Фильтр по срокам задач. Обе даты включены в отчёт (UTC).</p></div>
    </div>
    <section className={layout.panel} aria-label="Отчёт по приоритетам">
      <div className={styles.presets} role="group" aria-label="Быстрый выбор периода">
        {presets.map(({ days, label }) => {
          const range = recentReportDates(days)
          return <Button key={days} variant="secondary" aria-pressed={!changed && sameReportDates(dates, range)}
            onClick={() => selectDates(range)}>{label}</Button>
        })}
      </div>
      <form onSubmit={applyDates} className={styles.filters}>
        <Input label="Дата начала" type="date" required value={draft.date_from}
          onChange={(event) => setDraft({ ...draft, date_from: event.target.value })} />
        <Input label="Дата окончания" type="date" required value={draft.date_to}
          error={reversed ? 'Укажите дату не раньше начала периода.' : undefined}
          onChange={(event) => setDraft({ ...draft, date_to: event.target.value })} />
        <Button type="submit" disabled={reversed || (query.loading && !changed)}>Показать</Button>
        <div className={styles.exports}>
          <Button variant="secondary" disabled={!canExport} onClick={() => exportReport('csv')}>Скачать CSV</Button>
          <Button variant="secondary" disabled={!canExport} onClick={() => exportReport('excel')}>Скачать Excel</Button>
        </div>
      </form>
      {download.downloading && <Loader label="Подготовка файла…" />}
      {download.error && <ErrorState title="Не удалось скачать отчёт" message={download.error} retry={download.retry} />}
      {query.loading && <Loader label="Подготовка отчёта…" />}
      {query.error && <ErrorState message={query.error} retry={query.refresh} />}
      {query.data && <Table caption={`Задачи по приоритетам за ${formatReportDate(dates.date_from)} — ${formatReportDate(dates.date_to)}`}
        columns={columns} rows={rows} rowKey={(row) => row.priority} emptyMessage="За выбранный период нет задач." />}
    </section>
  </>
}
