import * as SecureStore from 'expo-secure-store'
import AsyncStorage from '@react-native-async-storage/async-storage'

// ─── SECURE STORAGE (tokens, sensitive data) ──────────
export const secureStorage = {
  set: async (key: string, value: string): Promise<void> => {
    await SecureStore.setItemAsync(key, value)
  },
  get: async (key: string): Promise<string | null> => {
    return await SecureStore.getItemAsync(key)
  },
  delete: async (key: string): Promise<void> => {
    await SecureStore.deleteItemAsync(key)
  },
}

// ─── ASYNC STORAGE (non-sensitive, offline data) ──────
export const storage = {
  set: async (key: string, value: unknown): Promise<void> => {
    await AsyncStorage.setItem(key, JSON.stringify(value))
  },
  get: async <T>(key: string): Promise<T | null> => {
    const item = await AsyncStorage.getItem(key)
    return item ? (JSON.parse(item) as T) : null
  },
  delete: async (key: string): Promise<void> => {
    await AsyncStorage.removeItem(key)
  },
  clear: async (): Promise<void> => {
    await AsyncStorage.clear()
  },
}

// ─── STORAGE KEYS (central reference) ─────────────────
export const STORAGE_KEYS = {
  ACCESS_TOKEN: 'aethra_access_token',
  REFRESH_TOKEN: 'aethra_refresh_token',
  WORKOUT_PLAN: 'aethra_workout_plan',
  DIET_PLAN: 'aethra_diet_plan',
  TODAYS_WORKOUT: 'aethra_todays_workout',
  TODAYS_MEALS: 'aethra_todays_meals',
  LAST_SYNC: 'aethra_last_sync',
  ONBOARDING_DRAFT: 'aethra_onboarding_draft',
} as const

