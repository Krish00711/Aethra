import { create } from 'zustand'

type Any = any

interface ExerciseSession {
	exerciseId: string
	sets: Any[]
}

interface ActiveSession {
	startTime: Date | null
	exercises: ExerciseSession[]
	currentExerciseIndex: number
	currentSet: number
	isResting: boolean
	restTimeRemaining: number
	totalVolumeKg: number
	elapsedSeconds: number
}

interface WorkoutState {
	activePlan: Any | null
	todaysWorkout: Any | null
	currentSession: ActiveSession | null
	workoutHistory: Any[]
	isLoading: boolean
	error: string | null

	setActivePlan: (plan: Any | null) => void
	setTodaysWorkout: (w: Any | null) => void
	startSession: (workout: Any) => void
	completeSet: (exerciseIndex: number, setData: Any) => void
	nextExercise: () => void
	startRest: (seconds: number) => void
	decrementRest: () => void
	endSession: () => void
	setHistory: (logs: Any[]) => void
	setLoading: (loading: boolean) => void
	setError: (err: string | null) => void
}

export const useWorkoutStore = create<WorkoutState>((set, get) => ({
	activePlan: null,
	todaysWorkout: null,
	currentSession: null,
	workoutHistory: [],
	isLoading: false,
	error: null,

	setActivePlan: (plan) => set({ activePlan: plan }),
	setTodaysWorkout: (w) => set({ todaysWorkout: w }),

	startSession: (workout) => {
		const session: ActiveSession = {
			startTime: new Date(),
			// Preserve full exercise data from the plan, add completedSets array separately
			exercises: (workout?.exercises || []).map((ex: any) => ({
				...ex,
				exerciseId: ex.exerciseId ?? ex.id ?? ex.name,
				completedSets: [],  // logged set data {weight, reps, timestamp}
			})),
			currentExerciseIndex: 0,
			currentSet: 0,
			isResting: false,
			restTimeRemaining: 0,
			totalVolumeKg: 0,
			elapsedSeconds: 0,
		}
		set({ currentSession: session })
	},

	completeSet: (exerciseIndex, setData) => {
		set((state: any) => {
			const session = state.currentSession
			if (!session) return {}
			const exercises = session.exercises ? [...session.exercises] : []
			const ex = exercises[exerciseIndex]
			if (!ex) return {}
			// Push to completedSets, NOT sets (sets = planned count from API)
			const updatedEx = { ...ex, completedSets: [...(ex.completedSets || []), setData] }
			exercises[exerciseIndex] = updatedEx
			const newVolume = (session.totalVolumeKg || 0) + (setData.weight || 0) * (setData.reps || 0)
			return {
				currentSession: {
					...session,
					exercises,
					currentSet: (session.currentSet || 0) + 1,
					totalVolumeKg: newVolume,
				}
			}
		})
	},

	nextExercise: () => set((s: any) => ({ currentSession: s.currentSession ? { ...s.currentSession, currentExerciseIndex: s.currentSession.currentExerciseIndex + 1, currentSet: 0 } : s.currentSession })),

	startRest: (seconds) => set((s: any) => ({ currentSession: s.currentSession ? { ...s.currentSession, isResting: true, restTimeRemaining: seconds } : s.currentSession })),

	decrementRest: () => set((s: any) => {
		if (!s.currentSession) return {}
		const rem = Math.max(0, (s.currentSession.restTimeRemaining || 0) - 1)
		return { currentSession: { ...s.currentSession, restTimeRemaining: rem, isResting: rem > 0 } }
	}),

	endSession: () => set((s: any) => ({ workoutHistory: [...(s.workoutHistory || []), s.currentSession].filter(Boolean), currentSession: null })),

	setHistory: (logs) => set({ workoutHistory: logs }),
	setLoading: (loading) => set({ isLoading: loading }),
	setError: (err) => set({ error: err }),
}))

export default useWorkoutStore
