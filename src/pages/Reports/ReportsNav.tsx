import { NavLink } from 'react-router-dom'
import styles from './TaskReports.module.css'

export function ReportsNav() {
  return <nav aria-label="Разделы отчётов" className={styles.nav}>
    <NavLink to="/reports" end>Дашборд</NavLink>
    <NavLink to="/reports/priorities">По приоритетам</NavLink>
    <NavLink to="/reports/projects">По проектам</NavLink>
  </nav>
}
