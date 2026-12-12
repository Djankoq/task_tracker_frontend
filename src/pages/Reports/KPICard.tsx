import layout from '../Pages.module.css'
import { formatReportNumber } from './reportFormat'
import styles from './TaskReports.module.css'

export function KPICard({ label, value, color }: { label: string; value: number; color: string }) {
  return <div className={`${layout.panel} ${styles.metric}`}>
    <dt>{label}</dt>
    <dd style={{ color }}>{formatReportNumber(value)}</dd>
  </div>
}
