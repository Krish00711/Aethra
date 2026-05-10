import { create } from 'zustand'

type Any = any

interface ProgressState {
	overview: Any | null
	weightHistory: Any[]
	predictions: Any | null
	isLoading: boolean

	setOverview: (data: Any) => void
	setWeightHistory: (history: Any[]) => void
	addWeightEntry: (entry: Any) => void
	setPredictions: (data: Any) => void
	setLoading: (loading: boolean) => void
}

export const useProgressStore = create<ProgressState>((set, get) => ({
	overview: null,
	weightHistory: [],
	predictions: null,
	isLoading: false,

	setOverview: (data) => set({ overview: data }),
	setWeightHistory: (history) => set({ weightHistory: history }),
	addWeightEntry: (entry) => set((s) => ({ weightHistory: [...(s.weightHistory || []), entry] })),
	setPredictions: (data) => set({ predictions: data }),
	setLoading: (loading) => set({ isLoading: loading }),
}))

export default useProgressStore
