import axios, { AxiosError, AxiosInstance } from 'axios'
import * as SecureStore from 'expo-secure-store'

const BASE_URL = process.env.EXPO_PUBLIC_API_URL ||
  'http://localhost:5000/api/v1'

const ACCESS_KEY = 'aethra_access_token'
const REFRESH_KEY = 'aethra_refresh_token'

// Create base axios instance
const baseApi: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
})

// Wrapper type that returns unwrapped data
interface UnwrappedAxiosInstance extends AxiosInstance {
  get: <T = any>(url: string, config?: any) => Promise<T>
  post: <T = any>(url: string, data?: any, config?: any) => Promise<T>
  put: <T = any>(url: string, data?: any, config?: any) => Promise<T>
  delete: <T = any>(url: string, config?: any) => Promise<T>
}

const api = baseApi as any as UnwrappedAxiosInstance

let isRefreshing = false
let refreshPromise: Promise<string | null> | null = null

async function getAccessToken(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(ACCESS_KEY)
  } catch (e) {
    return null
  }
}

async function getRefreshToken(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(REFRESH_KEY)
  } catch (e) {
    return null
  }
}

export async function setAuthTokens(accessToken: string | null, refreshToken?: string | null) {
  try {
    if (accessToken) await SecureStore.setItemAsync(ACCESS_KEY, accessToken)
    else await SecureStore.deleteItemAsync(ACCESS_KEY)

    if (typeof refreshToken !== 'undefined') {
      if (refreshToken) await SecureStore.setItemAsync(REFRESH_KEY, refreshToken)
      else await SecureStore.deleteItemAsync(REFRESH_KEY)
    }
  } catch (e) {
    // ignore storage errors
  }
}

export async function clearAuthTokens() {
  try {
    await SecureStore.deleteItemAsync(ACCESS_KEY)
    await SecureStore.deleteItemAsync(REFRESH_KEY)
  } catch (e) {
    // ignore
  }
}

// Allow app to provide a navigation callback at runtime.
// Example: (global as any).navigateToLogin = () => navigation.reset({ routes: [{ name: 'Login' }] })
function navigateToLogin() {
  try {
    const g: any = global as any
    if (g && typeof g.navigateToLogin === 'function') {
      g.navigateToLogin()
    }
  } catch (e) {
    // noop
  }
}

// Request interceptor: attach bearer token if present
baseApi.interceptors.request.use(async (config) => {
  const token = await getAccessToken()
  if (token && config && config.headers) {
    config.headers.Authorization = `Bearer ${token}`
  }
  if (__DEV__) {
    console.log(`→ ${(config.method ?? 'GET').toUpperCase()} ${config.url}`)
  }
  return config
})

// Helper to perform refresh using a plain axios instance (no interceptors)
async function performRefresh(): Promise<string | null> {
  if (isRefreshing && refreshPromise) return refreshPromise
  isRefreshing = true
  refreshPromise = (async () => {
    try {
      const refreshToken = await getRefreshToken()
      if (!refreshToken) return null
      const resp = await axios.post(`${BASE_URL}/auth/refresh`, { refreshToken }, { timeout: 15000 })
      const data = resp?.data
      const newAccess = data?.accessToken || null
      const newRefresh = data?.refreshToken || null
      if (newAccess) await setAuthTokens(newAccess, newRefresh ?? undefined)
      return newAccess
    } catch (e) {
      await clearAuthTokens()
      return null
    } finally {
      isRefreshing = false
      refreshPromise = null
    }
  })()
  return refreshPromise
}

// Response interceptor: unwrap data, handle 401 refresh, network/timeouts
baseApi.interceptors.response.use(
  (response) => response.data as any,
  async (error: AxiosError<any>) => {
    const originalRequest: any = (error && (error.config as any)) || {}

    // Timeout
    if (error.code === 'ECONNABORTED') {
      return Promise.reject(new Error('Request timed out'))
    }

    // Network error (no response)
    if (!error.response) {
      return Promise.reject(new Error('No internet connection'))
    }

    const status = error.response.status

    if (status === 401 && !originalRequest._retry) {
      originalRequest._retry = true
      const newAccess = await performRefresh()
      if (newAccess) {
        originalRequest.headers = originalRequest.headers || {}
        originalRequest.headers.Authorization = `Bearer ${newAccess}`
        try {
          const retryResp = await axios({ ...originalRequest, baseURL: BASE_URL })
          return Promise.resolve(retryResp.data as any)
        } catch (e) {
          // fallthrough to logout
        }
      }
      // refresh failed
      await clearAuthTokens()
      navigateToLogin()
      return Promise.reject(new Error('Unauthorized'))
    }

    // Other errors: try to extract message
    const respData = error.response.data
    const message = respData?.message || respData?.error || error.message || 'Request failed'
    return Promise.reject(new Error(message))
  }
)

export default api
