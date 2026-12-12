import { useCallback, useEffect, useRef, useState } from 'react'
import { CategoryScale, Chart, Legend, LineController, LineElement, LinearScale, PointElement, Tooltip } from 'chart.js'
import { createDashboardLoader, type DeadlinePoint, type Period, type TaskCounts } from '../../api/reports'
import { SelectField } from '../../components/forms/FormControls'
import { Loader, Table, type Column } from '../../components/ui'
import { ErrorState } from '../../components/ui/ErrorState'
import { useQuery } from '../../hooks/useQuery'
import layout from '../Pages.module.css'
import { KPICard } from './KPICard'
import { formatReportDate, formatReportDay, formatReportNumber } from './reportFormat'
import { ReportsNav } from './ReportsNav'
import styles from './TaskReports.module.css'

Chart.register(LineController, LineElement, PointElement, CategoryScale, Legend, LinearScale, Tooltip)

const metrics: { key: keyof TaskCounts; label: string; color: string; dash?: number[] }[] = [
  { key: 'total_tasks', label: 'Всего задач', color: '#655bc1' },
  { key: 'completed_tasks', label: 'Выполнено', color: '#267756', dash: [6, 4] },
  { key: 'overdue_tasks', label: 'Просрочено', color: '#b34d59', dash: [2, 4] },
]
const cardMetrics = [...metrics, { key: 'in_progress_tasks', label: 'В работе', color: '#8b5b18' } as const]
const chartColumns: Column<DeadlinePoint>[] = [
  { key: 'day', header: 'Дата срока', render: (row) => formatReportDate(row.day) },
  ...metrics.map(({ key, label }): Column<DeadlinePoint> => ({
    key, header: label, align: 'right', render: (row) => formatReportNumber(row[key]),
  })),
]

function DeadlineChart({ points }: { points: DeadlinePoint[] }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (!canvas.current) return
    const chart = new Chart(canvas.current, {
      type: 'line',
      data: {
        labels: points.map(({ day }) => formatReportDay(day)),
        datasets: metrics.map(({ key, label, color, dash }) => ({
          label, data: points.map((point) => point[key]),
          borderColor: color, backgroundColor: color, borderDash: dash,
          borderWidth: 2, pointRadius: points.length <= 30 ? 2 : 0,
        })),
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        locale: 'ru-RU',
        interaction: { mode: 'index', intersect: false },
        scales: {
          x: { grid: { display: false }, ticks: { maxTicksLimit: 12, maxRotation: 0 } },
          y: { beginAtZero: true, ticks: { precision: 0 } },
        },
        plugins: {
          legend: { position: 'bottom' },
          tooltip: {
            callbacks: {
              title: (items) => items.length ? formatReportDate(points[items[0].dataIndex].day) : '',
            },
          },
        },
      },
    })
    return () => chart.destroy()
  }, [points])
  return <section className={layout.panel} aria-labelledby="deadlines-title">
    <div className={layout.panelHeader}><h2 id="deadlines-title">Задачи по дням срока</h2></div>
    <div className={styles.chart}>
      <canvas ref={canvas} role="img" aria-label="Линейный график количества задач, выполненных и просроченных по дням срока" />
    </div>
    <details className={styles.chartDetails}>
      <summary>Таблица с данными графика</summary>
      <Table rows={points} rowKey={(row) => row.day} columns={chartColumns} caption="Задачи по дням срока" />
    </details>
  </section>
}

export default function TaskDashboard() {
  const [period, setPeriod] = useState<Period>('month')
  const [loadDashboard] = useState(createDashboardLoader)
  const load = useCallback((signal: AbortSignal) => loadDashboard(period, signal), [loadDashboard, period])
  const query = useQuery(load)
  const data = query.data
  return <>
    <ReportsNav />
    <div className={layout.heading}>
      <div><h1>Дашборд задач</h1><p className={layout.subtitle}>Учитываются сроки задач в доступных вам проектах. Даты в UTC.</p></div>
      <SelectField label="Период" value={period} onChange={(event) => setPeriod(event.target.value as Period)}>
        <option value="week">Последние 7 дней</option>
        <option value="month">Последние 30 дней</option>
        <option value="year">Последние 365 дней</option>
      </SelectField>
    </div>
    {query.loading && <Loader label="Загрузка показателей…" />}
    {query.error && <ErrorState message={query.error} retry={query.refresh} />}
    {data && <>
      <p className={styles.dateRange}>{formatReportDate(data.summary.date_from)} — {formatReportDate(data.summary.date_to)}</p>
      <dl className={styles.kpis}>
        {cardMetrics.map(({ key, label, color }) => <KPICard key={key} label={label} color={color} value={data.summary[key]} />)}
      </dl>
      {data.summary.total_tasks > 0 ? <DeadlineChart points={data.points} />
        : <p className={`${layout.panel} ${styles.empty}`} role="status">За выбранный период нет задач. Выберите другой период.</p>}
    </>}
  </>
}
