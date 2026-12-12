export const statusLabels = { todo: 'К выполнению', in_progress: 'В работе', in_review: 'На проверке', done: 'Готово' } as const
export const priorityLabels = { low: 'Низкий', medium: 'Средний', high: 'Высокий' } as const
export const roleLabels = { manager: 'Руководитель', executor: 'Исполнитель', observer: 'Наблюдатель' } as const
export const userRoleLabels = { user: 'Пользователь', manager: 'Менеджер', admin: 'Администратор' } as const

const roleLevels = { user: 0, manager: 1, admin: 2 } as const
export function hasRole(role: keyof typeof roleLevels, minimum: keyof typeof roleLevels) {
  return roleLevels[role] >= roleLevels[minimum]
}
