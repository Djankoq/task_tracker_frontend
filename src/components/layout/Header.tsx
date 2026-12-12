import { Link, NavLink } from 'react-router-dom'
import { Button, Icon, type IconName } from '../ui'
import { useAuth } from '../../contexts/AuthContext'
import type { UserRole } from '../../types'
import { hasRole } from '../../types/labels'
import styles from './Layout.module.css'
const links: { to: string; label: string; icon: IconName; role?: UserRole }[] = [
  { to: '/', label: 'Обзор', icon: 'grid' },
  { to: '/projects', label: 'Проекты', icon: 'folder' },
  { to: '/tasks', label: 'Задачи', icon: 'check' },
  { to: '/users', label: 'Пользователи', icon: 'users', role: 'admin' },
  { to: '/reports', label: 'Отчёты', icon: 'chart', role: 'manager' },
]
export function Header() {
  const { user, logout, loading } = useAuth()
  return <header className={styles.header}><div className={styles.headerInner}>
    <Link to="/" className={styles.brand} aria-label="Task Tracker — главная"><span className={styles.logo}><Icon name="check" size={21} /></span>task<span className={styles.brandLight}>tracker</span></Link>
    {user && <nav className={styles.nav} aria-label="Основная навигация">{links.filter(({ role }) => hasRole(user.role, role || 'user')).map(({ to, label, icon }) =>
      <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => styles.navLink + ' ' + (isActive ? styles.active : '')}><Icon name={icon} size={17} />{label}</NavLink>)}</nav>}
    {user ? <Button variant="secondary" className={styles.account} onClick={logout}>Выйти</Button>
      : !loading && <nav className={styles.accountLinks} aria-label="Аккаунт">
        <NavLink to="/login">Вход</NavLink><NavLink to="/register">Регистрация</NavLink>
      </nav>}
  </div></header>
}
