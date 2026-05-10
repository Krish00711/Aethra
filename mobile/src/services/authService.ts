import api, { setAuthTokens, clearAuthTokens } from './api'

export async function login(email: string, password: string) {
  const res = await api.post('/auth/login', { email, password })
  // Backend returns: { success, message, data: { user, accessToken } }
  // Axios interceptor returns response.data, so res = { success, message, data: {...} }
  const payload = res?.data || res
  try {
    if (payload?.accessToken) await setAuthTokens(payload.accessToken, payload?.refreshToken)
  } catch (e) {}
  return payload
}

export async function register(userData: any) {
  const res = await api.post('/auth/register', userData)
  const payload = res?.data || res
  try {
    if (payload?.accessToken) await setAuthTokens(payload.accessToken, payload?.refreshToken)
  } catch (e) {}
  return payload
}

export async function logout() {
  try {
    await api.post('/auth/logout')
  } finally {
    await clearAuthTokens()
    // optionally navigate to login; api handles navigation on 401
  }
}

export async function getMe() {
  const data = await api.get('/auth/me')
  return data
}

export async function refreshToken() {
  const data = await api.post('/auth/refresh')
  return data
}

export async function changePassword(payload: { currentPassword: string; newPassword: string }) {
  const data = await api.put('/auth/password', payload)
  return data
}

export default {
  login,
  register,
  logout,
  getMe,
  refreshToken,
  changePassword,
}
