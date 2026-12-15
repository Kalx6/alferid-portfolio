import { useCallback, useEffect, useMemo, useState } from 'react'
import { AuthContext } from './AuthContext'
import { api, ApiError } from '../lib/api'

export default function AuthProvider({ children }) {
  const [state, setState] = useState({ status: 'loading', admin: null })

  useEffect(() => {
    let cancelled = false
    api('/admin/me')
      .then((data) => {
        if (!cancelled) setState({ status: 'signedIn', admin: data.admin })
      })
      .catch(() => {
        if (!cancelled) setState({ status: 'signedOut', admin: null })
      })
    return () => {
      cancelled = true
    }
  }, [])

  // Step 1 of signing in. Returns { challenge } when a two-factor code is still needed.
  const login = useCallback(async (email, password) => {
    const data = await api('/admin/login', { method: 'POST', body: { email, password } })
    if (data.twoFactorRequired) return { challenge: data.challenge }
    setState({ status: 'signedIn', admin: data.admin })
    return null
  }, [])

  // Step 2: the 6-digit code.
  const verifyTwoFactor = useCallback(async (challenge, code) => {
    const data = await api('/admin/login/2fa', { method: 'POST', body: { challenge, code } })
    setState({ status: 'signedIn', admin: data.admin })
  }, [])

  const logout = useCallback(async () => {
    try {
      await api('/admin/logout', { method: 'POST' })
    } finally {
      setState({ status: 'signedOut', admin: null })
    }
  }, [])

  // For admin API calls: a 401 means the session ended, so sign out here too.
  const request = useCallback(async (path, options) => {
    try {
      return await api(path, options)
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setState({ status: 'signedOut', admin: null })
      }
      throw error
    }
  }, [])

  const refresh = useCallback(async () => {
    const data = await request('/admin/me')
    setState({ status: 'signedIn', admin: data.admin })
  }, [request])

  const value = useMemo(
    () => ({ ...state, login, verifyTwoFactor, logout, request, refresh }),
    [state, login, verifyTwoFactor, logout, request, refresh],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
