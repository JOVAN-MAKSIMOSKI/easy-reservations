import React, { createContext, useState, useEffect } from 'react'
import { postJSON, getJSON } from './api'

type User = { _id?: string; name?: string; email?: string }

export const AuthContext = createContext<any>(null)

export const AuthProvider = ({ children }: any) => {
  const [user, setUser] = useState<User | null>(null)
  const [lastRefresh, setLastRefresh] = useState<number>(0)
  const refreshIntervalRef = React.useRef<number | null>(null)
  const [refreshError, setRefreshError] = useState<string | null>(null)

  // How often to refresh proactively (minutes). Default to 14 (if access token is 15m)
  const REFRESH_INTERVAL_MIN = Number(import.meta.env.VITE_SIGN_EXPIRES_MIN) || 14

  const clearRefreshInterval = () => {
    if (refreshIntervalRef.current) {
      window.clearInterval(refreshIntervalRef.current)
      refreshIntervalRef.current = null
    }
  }

  const scheduleAutoRefresh = () => {
    clearRefreshInterval()
    // Schedule refresh every REFRESH_INTERVAL_MIN minutes
    const id = window.setInterval(async () => {
      const result = await refresh()
      if (!result.ok) {
        // stop automatic refresh to avoid repeated failing requests
        clearRefreshInterval()
      }
    }, REFRESH_INTERVAL_MIN * 60 * 1000)
    refreshIntervalRef.current = id
  }

  const register = async (payload: any) => {
    const res = await postJSON('/users/sign-up', payload)
    const data = await res.json().catch(() => null)
    console.log('[AuthContext] register response', res.status, data)
    // backend returns either { data: { user } } or { user }
    const userFromResponse = data?.data?.user || data?.user || data?.data?.userObj || null
    if (res.ok && userFromResponse) setUser(userFromResponse)
    // start auto-refresh after successful register
    if (res.ok) scheduleAutoRefresh()
    return { ok: res.ok, data }
  }

  const login = async (payload: any) => {
    const res = await postJSON('/users/login', payload)
    const data = await res.json().catch(() => null)
    console.log('[AuthContext] login response', res.status, data)
    const userFromResponse = data?.data?.user || data?.user || data?.data?.userObj || null
    if (res.ok && userFromResponse) setUser(userFromResponse)
    // start auto-refresh after successful login
    if (res.ok) scheduleAutoRefresh()
    return { ok: res.ok, data }
  }

  const logout = async () => {
    await postJSON('/users/logout', {})
    setUser(null)
    clearRefreshInterval()
  }

  const refresh = async () => {
    try {
      const res = await postJSON('/users/refresh-token', {})
      const data = await res.json().catch(() => null)
      console.log('[AuthContext] refresh response', res.status, data)
      const userFromResponse = data?.data?.user || data?.user || data?.data?.userObj || null
      if (res.ok) {
        setUser(userFromResponse)
        setLastRefresh(Date.now())
        setRefreshError(null)
      } else {
        const msg = data?.message || 'Refresh failed'
        setRefreshError(msg)
      }
      return { ok: res.ok, data }
    } catch (err: any) {
      const msg = err?.message || 'Refresh request failed'
      setRefreshError(msg)
      return { ok: false, data: null }
    }
  }

  useEffect(() => {
    // optionally, attempt to fetch /users/me on mount
    (async () => {
      try {
        const res = await getJSON('/users/me')
        if (res.ok) {
          const data = await res.json().catch(() => null)
          const userFromResponse = data?.data?.user || data?.user || data?.data?.userObj || null
          if (userFromResponse) {
            setUser(userFromResponse)
            scheduleAutoRefresh()
          }
        }
      } catch (e) {
        // ignore
      }
    })()

    // refresh on visibility change (tab focus)
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        // if last refresh was more than REFRESH_INTERVAL_MIN mins ago, refresh
        const now = Date.now()
        if (!lastRefresh || now - lastRefresh > REFRESH_INTERVAL_MIN * 60 * 1000) {
          refresh()
        }
      }
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      clearRefreshInterval()
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  return (
    <AuthContext.Provider value={{ user, register, login, logout, refresh }}>
      {children}
    </AuthContext.Provider>
  )
}
