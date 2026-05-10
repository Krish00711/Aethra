import { create } from 'zustand'

type Any = any

interface HabitsState {
  todaysHabits: Any | null   // { water, sleep, steps, mood }
  isLoading: boolean

  setTodaysHabits: (habits: Any) => void
  updateWater: (ml: number) => void
  updateSleep: (hrs: number) => void
  updateSteps: (steps: number) => void
  updateMood: (mood: string) => void
  setLoading: (loading: boolean) => void
}

export const useHabitsStore = create<HabitsState>((set) => ({
  todaysHabits: null,
  isLoading: false,

  setTodaysHabits: (habits) => set({ todaysHabits: habits }),

  updateWater: (ml) =>
    set((s) => ({
      todaysHabits: {
        ...(s.todaysHabits || {}),
        water: {
          ...(s.todaysHabits?.water || {}),
          consumedMl: (s.todaysHabits?.water?.consumedMl || 0) + ml,
        },
      },
    })),

  updateSleep: (hrs) =>
    set((s) => ({
      todaysHabits: {
        ...(s.todaysHabits || {}),
        sleep: { ...(s.todaysHabits?.sleep || {}), hours: hrs },
      },
    })),

  updateSteps: (steps) =>
    set((s) => ({
      todaysHabits: {
        ...(s.todaysHabits || {}),
        steps: { ...(s.todaysHabits?.steps || {}), count: steps },
      },
    })),

  updateMood: (mood) =>
    set((s) => ({
      todaysHabits: {
        ...(s.todaysHabits || {}),
        mood: { ...(s.todaysHabits?.mood || {}), value: mood },
      },
    })),

  setLoading: (loading) => set({ isLoading: loading }),
}))

export default useHabitsStore
