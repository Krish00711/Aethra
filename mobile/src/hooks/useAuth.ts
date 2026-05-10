import { useAuthStore } from '../store'
import authService from '../services/authService'
import { setAuthTokens, clearAuthTokens } from '../services/api'
import { router } from 'expo-router'

export const useAuth = () => {
  const { user, isAuthenticated, isLoading,
          setUser, setTokens, logout: clearStore,
          setLoading } = useAuthStore()

  const login = async (email: string, password: string) => {
    setLoading(true)
    try {
      const res: any = await authService.login(email, password)
      const payload = (res && (res.data ?? res))
      await setAuthTokens(payload?.accessToken, payload?.refreshToken)
      setUser(payload?.user)
      setTokens(payload?.accessToken)
      if (payload?.user?.isOnboardingComplete) {
        router.replace('/(tabs)/home')
      } else {
        router.replace('/(auth)/onboarding')
      }
    } finally {
      setLoading(false)
    }
  }

  const register = async (userData: object) => {
    setLoading(true)
    try {
      const res: any = await authService.register(userData)
      const payload = (res && (res.data ?? res))
      await setAuthTokens(payload?.accessToken, payload?.refreshToken)
      setUser(payload?.user)
      setTokens(payload?.accessToken)
      router.replace('/(auth)/onboarding')
    } finally {
      setLoading(false)
    }
  }

  const logout = async () => {
    try {
      await authService.logout()
    } catch {}
    await clearAuthTokens()
    clearStore()
    router.replace('/(auth)')
  }

  const loadUser = async () => {
    setLoading(true)
    try {
      const res: any = await authService.getMe()
      const payload = (res && (res.data ?? res))
      setUser(payload?.user)
      return payload?.user
    } catch {
      await clearAuthTokens()
      return null
    } finally {
      setLoading(false)
    }
  }

  return { user, isAuthenticated, isLoading,
           login, register, logout, loadUser }
}

export default useAuth
