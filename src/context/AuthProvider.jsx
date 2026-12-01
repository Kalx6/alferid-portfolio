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

  const login = useCallback(async (email, password) => {
    const data = await api('/admin/login', { method: 'POST', body: { email, password } })
    setState({ status: 'signedIn', admin: data.admin })
  }, [])

  const logout = useCallback(async () => {
    try {
      await api('/admin/logout', { method: 'POST' })
    } finally {
      setState({ status: 'signedOut', admin: null })
    }
  }, [])

  // For admin API calls from now on: a 401 means the session ended, so sign out here too.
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

  const value = useMemo(
    () => ({ ...state, login, logout, request }),
    [state, login, logout, request],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
