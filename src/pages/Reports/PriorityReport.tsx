import { useCallback, useState, type FormEvent } from 'react'
import { reportsApi, type PriorityCounts, type ReportDates, type ReportFormat } from '../../api/reports'
import { Button, Input, Loader, Table, type Column } from '../../components/ui'
import { ErrorState } from '../../components/ui/ErrorState'
import { useMutation } from '../../hooks/useMutation'
import { useQuery } from '../../hooks/useQuery'
import { priorityLabels } from '../../types/labels'
import layout from '../Pages.module.css'
import { ReportsNav } from './ReportsNav'
import styles from './TaskReports.module.css'

const columns: Column<PriorityCounts>[] = [
  { key: 'priority', header: 'Приоритет', render: (row) => priorityLabels[row.priority] },
  { key: 'total', header: 'Всего задач', align: 'right', render: (row) => row.total_tasks },
  { key: 'completed', header: 'Выполнено', align: 'right', render: (row) => row.completed_tasks },
  { key: 'overdue', header: 'Просрочено', align: 'right', render: (row) => row.overdue_tasks },
]
function defaultDates(): ReportDates {
  const today = new Date()
  const start = new Date(today)
  start.setUTCDate(today.getUTCDate() - 29)
  return { date_from: start.toISOString().slice(0, 10), date_to: today.toISOString().slice(0, 10) }
}

export function PriorityReport() {
  const [dates, setDates] = useState(defaultDates)
  const [draft, setDraft] = useState(dates)
  const load = useCallback((signal: AbortSignal) => reportsApi.byPriority(dates, signal), [dates])
  const query = useQuery(load)
  const download = useMutation()
  const reversed = Boolean(draft.date_from && draft.date_to && draft.date_from > draft.date_to)
  const changed = draft.date_from !== dates.date_from || draft.date_to !== dates.date_to
  function applyDates(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (reversed) return
    if (changed) setDates(draft)
    else query.refresh()
  }
  function exportReport(format: ReportFormat) {
    void download.run(() => reportsApi.exportPriority(format, dates), 'Файл скачивается.', () => {}, () => {})
  }
  const canExport = Boolean(query.data) && !changed && !download.saving

  return <>
    <ReportsNav />
    <div className={layout.heading}>
      <div><h1>Задачи по приоритетам</h1><p className={layout.subtitle}>Фильтр по срокам задач. Обе даты включены в отчёт (UTC).</p></div>
    </div>
    <section className={layout.panel} aria-label="Отчёт по приоритетам">
      <form onSubmit={applyDates} className={styles.filters}>
        <Input label="Дата начала" type="date" required value={draft.date_from}
          onChange={(event) => setDraft({ ...draft, date_from: event.target.value })} />
        <Input label="Дата окончания" type="date" required value={draft.date_to}
          error={reversed ? 'Укажите дату не раньше начала периода.' : undefined}
          onChange={(event) => setDraft({ ...draft, date_to: event.target.value })} />
        <Button type="submit" disabled={reversed || query.loading}>Показать</Button>
        <div className={styles.exports}>
          <Button variant="secondary" disabled={!canExport} onClick={() => exportReport('csv')}>Скачать CSV</Button>
          <Button variant="secondary" disabled={!canExport} onClick={() => exportReport('excel')}>Скачать Excel</Button>
        </div>
      </form>
      {download.error && <p className={layout.formError} role="alert">{download.error}</p>}
      {query.loading && <Loader label="Подготовка отчёта…" />}
      {query.error && <ErrorState message={query.error} retry={query.refresh} />}
      {query.data && <Table caption={`Задачи по приоритетам за ${dates.date_from} — ${dates.date_to}`}
        columns={columns} rows={query.data} rowKey={(row) => row.priority} />}
    </section>
  </>
}
