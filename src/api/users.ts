import { apiClient } from './client'
import { crudService } from './crud'
import type { ListParams, PageResponse, User, UserCreate, UserRole, UserUpdate } from '../types'
export const userSortFields = ['user_id', 'login', 'display_name', 'name', 'is_admin', 'role'] as const
export interface UserListParams extends ListParams {
  sort_by?: typeof userSortFields[number]; is_admin?: boolean; is_active?: boolean; project_id?: number
  role?: UserRole
  user_id_min?: number
  user_id_max?: number
}
export const usersApi = {
  ...crudService<User, UserCreate, UserUpdate, UserListParams>('users'),
  async getAll(params: UserListParams, signal?: AbortSignal) {
    return (await apiClient.get<PageResponse<User>>('/admin/users', { params, signal })).data
  },
  async me(signal?: AbortSignal) { return (await apiClient.get<User>('/users/me', { signal })).data },
}
