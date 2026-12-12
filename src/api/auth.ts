import type { User } from '../types'
import { apiClient } from './client'

export type LoginData = { login: string; password: string }
export type RegisterData = LoginData & { display_name: string }
type AccessToken = { access_token: string; token_type: 'bearer'; expires_in: number }
const publicRequest = { headers: { Authorization: false } } as const

export const authApi = {
  async login(payload: LoginData) {
    return (await apiClient.post<AccessToken>('/auth/login', payload, publicRequest)).data
  },
  async register(payload: RegisterData) {
    return (await apiClient.post<User>('/auth/register', payload, publicRequest)).data
  },
  async me(signal?: AbortSignal, token?: string) {
    const headers = token ? { Authorization: 'Bearer ' + token } : undefined
    return (await apiClient.get<User>('/auth/me', { signal, headers })).data
  },
  async logout(token: string) {
    await apiClient.post('/auth/logout', undefined, { headers: { Authorization: 'Bearer ' + token } })
  },
}
