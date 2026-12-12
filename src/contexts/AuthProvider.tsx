import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { authApi, type LoginData } from '../api/auth'
import { ApiError, getApiErrorMessage, getSessionToken, setSessionToken } from '../api/client'
import type { User } from '../types'
import { AuthContext } from './AuthContext'
import { useNotifications } from './NotificationContext'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(Boolean(getSessionToken()))
  const notify = useNotifications()

  const clearAuth = useCallback(() => {
    setSessionToken(null)
    setUser(null)
    setLoading(false)
  }, [])

  useEffect(() => {
    function expired() {
      clearAuth()
      notify('error', 'Сеанс истёк. Войдите снова.')
    }
    window.addEventListener('task-tracker:unauthorized', expired)
    return () => window.removeEventListener('task-tracker:unauthorized', expired)
  }, [clearAuth, notify])

  useEffect(() => {
    const token = getSessionToken()
    if (!token) return
    const controller = new AbortController()
    authApi.me(controller.signal).then((profile) => {
      if (!controller.signal.aborted && getSessionToken() === token) {
        setUser(profile)
        setLoading(false)
      }
    }).catch((error: unknown) => {
      if (!controller.signal.aborted && getSessionToken() === token) {
        clearAuth()
        notify('error', getApiErrorMessage(error))
      }
    })
    return () => controller.abort()
  }, [clearAuth, notify])

  async function login(credentials: LoginData) {
    const token = (await authApi.login(credentials)).access_token
    const profile = await authApi.me(undefined, token)
    setSessionToken(token)
    setUser(profile)
  }

  function logout() {
    const token = getSessionToken()
    clearAuth()
    if (!token) return
    void authApi.logout(token).catch((error: unknown) => {
      if (!(error instanceof ApiError && error.status === 401)) {
        notify('error', 'Сеанс в этой вкладке завершён. Сервер не подтвердил отзыв токена.')
      }
    })
  }

  return <AuthContext.Provider value={{ user, loading, login, register: authApi.register, logout }}>
    {children}
  </AuthContext.Provider>
}
