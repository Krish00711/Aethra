import { create } from 'zustand'

type Any = any

interface DietState {
	activePlan: Any | null
	todaysMeals: Any[]
	todaysLog: Any | null
	waterIntakeMl: number
	waterTargetMl: number
	isLoading: boolean

	setActivePlan: (plan: Any | null) => void
	setTodaysMeals: (meals: Any[]) => void
	setTodaysLog: (log: Any | null) => void
	logWater: (ml: number) => void
	setWaterTarget: (ml: number) => void
	setLoading: (loading: boolean) => void
}

export const useDietStore = create<DietState>((set, get) => ({
	activePlan: null,
	todaysMeals: [],
	todaysLog: null,
	waterIntakeMl: 0,
	waterTargetMl: 2000,
	isLoading: false,

	setActivePlan: (plan) => set({ activePlan: plan }),
	setTodaysMeals: (meals) => set({ todaysMeals: meals }),
	setTodaysLog: (log) => set({ todaysLog: log }),
	logWater: (ml) => set((s) => ({ waterIntakeMl: (s.waterIntakeMl || 0) + ml })),
	setWaterTarget: (ml) => set({ waterTargetMl: ml }),
	setLoading: (loading) => set({ isLoading: loading }),
}))

export default useDietStore
