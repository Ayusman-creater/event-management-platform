import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import api from '@/services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [organization, setOrganization] = useState(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let isActive = true

    api.get('/auth/me')
      .then(({ data }) => {
        if (isActive) setOrganization(data.data.organization)
      })
      .catch(() => {
        if (isActive) setOrganization(null)
      })
      .finally(() => {
        if (isActive) setIsLoading(false)
      })

    return () => {
      isActive = false
    }
  }, [])

  async function register(values) {
    const { data } = await api.post('/auth/register', values)
    setOrganization(data.data.organization)
    return data
  }

  async function login(values) {
    const { data } = await api.post('/auth/login', values)
    setOrganization(data.data.organization)
    return data
  }

  async function logout() {
    await api.post('/auth/logout')
    setOrganization(null)
  }

  const clearSession = useCallback(() => setOrganization(null), [])

  const value = useMemo(() => ({
    organization,
    isLoading,
    register,
    login,
    logout,
    clearSession,
  }), [organization, isLoading, clearSession])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}
