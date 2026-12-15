import { create } from 'zustand'
import { persist, type PersistStorage, type StorageValue } from 'zustand/middleware'
import type { AuthUser } from '@/pages/auth/login/types'

type AuthStatus = 'idle' | 'loading' | 'authenticated' | 'unauthenticated'

interface AuthTokens {
  accessToken: string
  refreshToken?: string
}

interface AuthState {
  user: AuthUser | null
  registrationIds: { clientId: string; userId: string } | null
  accessToken: string | null
  refreshToken: string | null
  isAuthenticated: boolean
  status: AuthStatus
  rememberMe: boolean
  login: (tokens: AuthTokens, user: AuthUser, rememberMe?: boolean) => void
  logout: () => void
  setUser: (user: AuthUser) => void
  setTokens: (tokens: Partial<AuthTokens>) => void
  setRegistrationIds: (ids: { clientId: string; userId: string } | null) => void
}

interface PersistedAuthState {
  user: AuthUser | null
  accessToken: string | null
  refreshToken: string | null
  rememberMe: boolean
}

const authStorage: PersistStorage<PersistedAuthState> = {
  getItem: (name) => {
    const value = sessionStorage.getItem(name) ?? localStorage.getItem(name)
    if (!value) return null

    try {
      return JSON.parse(value) as StorageValue<PersistedAuthState>
    } catch {
      sessionStorage.removeItem(name)
      localStorage.removeItem(name)
      return null
    }
  },
  setItem: (name, value) => {
    const activeStorage = value.state.rememberMe ? localStorage : sessionStorage
    const inactiveStorage = activeStorage === localStorage ? sessionStorage : localStorage
    activeStorage.setItem(name, JSON.stringify(value))
    inactiveStorage.removeItem(name)
  },
  removeItem: (name) => {
    sessionStorage.removeItem(name)
    localStorage.removeItem(name)
  },
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      registrationIds: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,
      status: 'idle',
      rememberMe: true,
      login: (tokens, user, rememberMe = true) =>
        set({
          user,
          registrationIds: null,
          accessToken: tokens.accessToken,
          refreshToken: tokens.refreshToken ?? null,
          isAuthenticated: true,
          status: 'authenticated',
          rememberMe,
        }),
      logout: () => {
        set({
          user: null,
          registrationIds: null,
          accessToken: null,
          refreshToken: null,
          isAuthenticated: false,
          status: 'idle',
          rememberMe: false,
        })
      },
      setUser: (user) => set({ user }),
      setRegistrationIds: (registrationIds) => set({ registrationIds }),
      setTokens: (tokens) =>
        set((state) => {
          const accessToken = tokens.accessToken ?? state.accessToken
          const isAuthenticated = Boolean(state.user && accessToken)
          return {
            accessToken,
            refreshToken: tokens.refreshToken ?? state.refreshToken,
            isAuthenticated,
            status: isAuthenticated ? 'authenticated' : 'idle',
          }
        }),
    }),
    {
      name: 'star-oil-auth',
      storage: authStorage,
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        rememberMe: state.rememberMe,
      }),
      merge: (persistedState, currentState) => {
        const persisted = persistedState as Partial<AuthState>
        const accessToken = persisted.accessToken ?? null
        const user = persisted.user ?? null
        const isAuthenticated = Boolean(accessToken && user)

        return {
          ...currentState,
          user,
          accessToken,
          refreshToken: persisted.refreshToken ?? null,
          isAuthenticated,
          status: isAuthenticated ? 'authenticated' : 'idle',
          rememberMe: persisted.rememberMe ?? true,
        }
      },
    },
  ),
)
