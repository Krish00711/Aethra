import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import * as SecureStore from 'expo-secure-store'

type User = any

interface AuthState {
	user: User | null
	accessToken: string | null
	isAuthenticated: boolean
	isOnboardingComplete: boolean
	isLoading: boolean

	setUser: (user: User | null) => void
	setTokens: (accessToken: string | null) => Promise<void>
	logout: () => Promise<void>
	updateUser: (updates: Partial<User>) => void
	setLoading: (loading: boolean) => void
}

const SECURE_KEY = 'aethra_access_token'

const secureStorage = {
	getItem: async (name: string) => {
		try {
			const v = await SecureStore.getItemAsync(name)
			return v
		} catch (e) {
			return null
		}
	},
	setItem: async (name: string, value: string) => {
		try {
			await SecureStore.setItemAsync(name, value)
		} catch (e) {
			// ignore
		}
	},
	removeItem: async (name: string) => {
		try {
			await SecureStore.deleteItemAsync(name)
		} catch (e) {
			// ignore
		}
	},
}

export const useAuthStore = create<AuthState>()(
	persist(
		(set, get) => ({
			user: null,
			accessToken: null,
			isAuthenticated: false,
			isOnboardingComplete: false,
			isLoading: false,

			setUser: (user) => set({ user, isAuthenticated: !!user }),

			setTokens: async (accessToken) => {
				set({ accessToken, isAuthenticated: !!accessToken })
				if (accessToken) {
					await secureStorage.setItem(SECURE_KEY, accessToken)
				} else {
					await secureStorage.removeItem(SECURE_KEY)
				}
			},

			logout: async () => {
				set({ user: null, accessToken: null, isAuthenticated: false })
				await secureStorage.removeItem(SECURE_KEY)
			},

			updateUser: (updates) => set((state: any) => ({ user: { ...(state.user || {}), ...updates } })),

			setLoading: (loading) => set({ isLoading: loading }),
		}),
		{
			name: 'aethra_auth',
			storage: {
				getItem: async (name: string) => {
					const v = await secureStorage.getItem(name)
					return v ? JSON.parse(v) : null
				},
				setItem: async (name: string, value: any) => {
					await secureStorage.setItem(name, JSON.stringify(value))
				},
				removeItem: async (name: string) => {
					await secureStorage.removeItem(name)
				},
			},
			partialize: (state) => ({ accessToken: state.accessToken }),
		}
	)
)

export default useAuthStore
