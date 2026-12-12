import { usersApi, userSortFields } from '../../api/users'
import { Badge, type Column } from '../../components/ui'
import { ResourceList } from '../../components/lists/ResourceList'
import type { ListFilter, RangeFilter } from '../../components/lists/FiltersPanel'
import { useAuth } from '../../contexts/AuthContext'
import { booleanFilter, positiveId, readListParams } from '../../utils/listParams'
import type { User, UserRole } from '../../types'
import { userRoleLabels } from '../../types/labels'
const columns: Column<User>[] = [
  { key: 'id', header: 'ID', sortKey: 'user_id', render: (user) => '#' + user.user_id },
  { key: 'name', header: 'Имя', sortKey: 'display_name', render: (user) => user.display_name },
  { key: 'login', header: 'Логин', sortKey: 'login', render: (user) => '@' + user.login },
  { key: 'role', header: 'Роль', sortKey: 'role', render: (user) => <Badge tone={user.role === 'admin' ? 'purple' : 'neutral'}>{userRoleLabels[user.role]}</Badge> },
  { key: 'activity', header: 'Статус', render: (user) => user.is_active ? 'Активен' : 'Заблокирован' },
]
const filters: ListFilter[] = [
  { name: 'role', label: 'Роль', options: Object.entries(userRoleLabels).map(([value, label]) => ({ value, label })) },
  { name: 'is_active', label: 'Активность', options: [{ value: 'true', label: 'Активные' }, { value: 'false', label: 'Неактивные' }] },
  { name: 'project_id', label: 'ID проекта', type: 'number' },
]
const ranges: RangeFilter[] = [
  { label: 'ID пользователя', lower: 'user_id_min', upper: 'user_id_max', type: 'number' },
]
function loadPage(query: URLSearchParams, signal: AbortSignal) {
  const role = query.get('role')
  return usersApi.getAll({
    ...readListParams(query, userSortFields, 'user_id'),
    is_admin: booleanFilter(query.get('is_admin')), is_active: booleanFilter(query.get('is_active')),
    role: role && Object.hasOwn(userRoleLabels, role) ? role as UserRole : undefined,
    project_id: positiveId(query.get('project_id')),
    user_id_min: positiveId(query.get('user_id_min')),
    user_id_max: positiveId(query.get('user_id_max')),
  }, signal)
}
export function UsersList() {
  const { user } = useAuth()
  return <ResourceList title="Пользователи" subtitle="Участники команды и их роли. Данные загружаются из API."
    basePath="/users" columns={columns} loadPage={loadPage} remove={usersApi.delete}
    rowId={(row) => row.user_id} rowName={(row) => row.display_name}
    filters={filters} ranges={ranges} sortFields={userSortFields} defaultSort="user_id"
    canDelete={(row) => row.user_id !== user?.user_id} />
}
