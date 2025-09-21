import React, { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { api, setAccessToken, tryBootstrapFromRefresh, decodeJwt } from '../lib/jwt-http'

export type User = { id: number; username: string; role: string }

type AuthState = {
  user: User | null
  loading: boolean
  login: (username: string, password: string) => Promise<void>
  logout: () => Promise<void>
}

const AuthCtx = createContext<AuthState | undefined>(undefined)

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    (async () => {
      try {
        const refreshed = await tryBootstrapFromRefresh() // gets a new access token if refresh cookie exists
        if (refreshed) {
          // fetch current user (requires a protected /api/me on the backend)
          const me = await api<{ id: number; username: string; role: string }>('/api/me')
          setUser(me)
        } else {
          setUser(null)
        }
      } catch {
        setUser(null)
      } finally {
        setLoading(false)
      }
    })()
  }, [])

  const login = async (username: string, password: string) => {
    const res = await api<{ ok: boolean; user: User; access_token: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password })
    })
    setAccessToken(res.access_token)
    if (res.user) setUser(res.user)
    else {
      const claims = decodeJwt<any>(res.access_token)
      if (claims) setUser({ id: Number(claims.sub), username: claims.username, role: claims.role })
    }
  }

  const logout = async () => {
    await api('/api/auth/logout', { method: 'POST' })
    setUser(null)
    setAccessToken(null)
  }

  const value = useMemo(() => ({ user, loading, login, logout }), [user, loading])
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthCtx)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
