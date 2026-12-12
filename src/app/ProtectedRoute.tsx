import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { Loader } from '../components/ui'
import { ErrorState } from '../components/ui/ErrorState'
import { useAuth } from '../contexts/AuthContext'
import type { UserRole } from '../types'
import { hasRole, userRoleLabels } from '../types/labels'

export function ProtectedRoute({ role = 'user' }: { role?: UserRole }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <Loader label="Проверка сеанса…" />
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  if (!hasRole(user.role, role)) return <ErrorState title="Недостаточно прав" message={`Требуемая роль — «${userRoleLabels[role]}».`} />
  return <Outlet />
}
