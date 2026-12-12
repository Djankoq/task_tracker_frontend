import { createContext, useContext } from 'react'
import type { LoginData, RegisterData } from '../api/auth'
import type { User } from '../types'

interface AuthState {
  user: User | null
  loading: boolean
  login: (credentials: LoginData) => Promise<void>
  register: (details: RegisterData) => Promise<User>
  logout: () => void
}

export const AuthContext = createContext<AuthState | null>(null)

export function useAuth() {
  const auth = useContext(AuthContext)
  if (!auth) throw new Error('AuthProvider is missing')
  return auth
}
