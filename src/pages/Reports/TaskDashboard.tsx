import { useCallback, useEffect, useRef, useState } from 'react'
import { BarController, BarElement, CategoryScale, Chart, Legend, LinearScale, Tooltip } from 'chart.js'
import { reportsApi, type DeadlinePoint, type Period, type TaskCounts } from '../../api/reports'
import { SelectField } from '../../components/forms/FormControls'
import { Loader, Table, type Column } from '../../components/ui'
import { ErrorState } from '../../components/ui/ErrorState'
import { useQuery } from '../../hooks/useQuery'
import layout from '../Pages.module.css'
import { ReportsNav } from './ReportsNav'
import styles from './TaskReports.module.css'

Chart.register(BarController, BarElement, CategoryScale, Legend, LinearScale, Tooltip)

const metrics: { key: keyof TaskCounts; label: string; color: string }[] = [
  { key: 'total_tasks', label: 'Всего задач', color: '#655bc1' },
  { key: 'completed_tasks', label: 'Выполнено', color: '#32866c' },
  { key: 'overdue_tasks', label: 'Просрочено', color: '#b34d59' },
]
const dateLabel = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', timeZone: 'UTC' })
const numberLabel = new Intl.NumberFormat('ru-RU')
const chartColumns: Column<DeadlinePoint>[] = [
  { key: 'day', header: 'Дата срока', render: (row) => dateLabel.format(new Date(row.day)) },
  ...metrics.map(({ key, label }): Column<DeadlinePoint> => ({
    key, header: label, align: 'right', render: (row) => row[key],
  })),
]

function DeadlineChart({ points }: { points: DeadlinePoint[] }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (!canvas.current) return
    const chart = new Chart(canvas.current, {
      type: 'bar',
      data: {
        labels: points.map(({ day }) => dateLabel.format(new Date(day))),
        datasets: metrics.map(({ key, label, color }) => ({
          label, data: points.map((point) => point[key]), backgroundColor: color, borderRadius: 3,
        })),
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        scales: {
          x: { grid: { display: false }, ticks: { maxTicksLimit: 12, maxRotation: 0 } },
          y: { beginAtZero: true, ticks: { precision: 0 } },
        },
        plugins: { legend: { position: 'bottom' } },
      },
    })
    return () => chart.destroy()
  }, [points])
  return <section className={layout.panel} aria-labelledby="deadlines-title">
    <div className={layout.panelHeader}><h2 id="deadlines-title">Задачи по дням срока</h2></div>
    <div className={styles.chart}>
      <canvas ref={canvas} role="img" aria-label="График количества задач, выполненных и просроченных по дням срока" />
    </div>
    <details className={styles.chartDetails}>
      <summary>Таблица с данными графика</summary>
      <Table rows={points} rowKey={(row) => row.day} columns={chartColumns} caption="Задачи по дням срока" />
    </details>
  </section>
}

export default function TaskDashboard() {
  const [period, setPeriod] = useState<Period>('month')
  const load = useCallback((signal: AbortSignal) => reportsApi.dashboard(period, signal), [period])
  const query = useQuery(load)
  const data = query.data
  return <>
    <ReportsNav />
    <div className={layout.heading}>
      <div><h1>Дашборд задач</h1><p className={layout.subtitle}>Учитываются сроки задач в доступных вам проектах. Даты в UTC.</p></div>
      <SelectField label="Период" value={period} onChange={(event) => setPeriod(event.target.value as Period)}>
        <option value="week">Последние 7 дней</option>
        <option value="month">Последние 30 дней</option>
      </SelectField>
    </div>
    {query.loading && <Loader label="Загрузка показателей…" />}
    {query.error && <ErrorState message={query.error} retry={query.refresh} />}
    {data && <>
      <p className={styles.dateRange}>{dateLabel.format(new Date(data.summary.date_from))} — {dateLabel.format(new Date(data.summary.date_to))}</p>
      <dl className={styles.kpis}>
        {metrics.map(({ key, label, color }) => <div key={key} className={`${layout.panel} ${styles.metric}`}>
          <dt>{label}</dt><dd style={{ color }}>{numberLabel.format(data.summary[key])}</dd>
        </div>)}
      </dl>
      <DeadlineChart points={data.points} />
    </>}
  </>
}
