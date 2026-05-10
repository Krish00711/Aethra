import { useWorkoutStore } from '../store'
import { workoutService } from '../services/workoutService'

// Helper: axios interceptor returns response.data = { success, message, data: {...} }
// So we need to unwrap .data from that
const unwrap = (res: any) => {
  if (!res) return null
  // If it has a 'data' key that's an object (not array), unwrap it
  if (res?.data && typeof res.data === 'object' && !Array.isArray(res.data)) {
    // Check if it's the API wrapper { success, message, data }
    if ('success' in res || 'message' in res) return res.data
    return res.data
  }
  return res
}

export const useWorkout = () => {
  const store = useWorkoutStore()

  const fetchActivePlan = async () => {
    store.setLoading(true)
    try {
      const res: any = await workoutService.getActivePlan()
      const plan = unwrap(res)?.plan || unwrap(res)
      store.setActivePlan(plan)
    } catch (err: any) {
      // 404 = no plan yet, not an error
      if (!err?.message?.includes('404') && !err?.message?.includes('No active')) {
        store.setError(err?.message)
      }
      store.setActivePlan(null)
    } finally {
      store.setLoading(false)
    }
  }

  const fetchTodaysWorkout = async () => {
    try {
      const res: any = await workoutService.getTodaysWorkout()
      const workout = unwrap(res)?.workout || unwrap(res)
      store.setTodaysWorkout(workout)
    } catch (err: any) {
      store.setTodaysWorkout(null)
    }
  }

  const generatePlan = async () => {
    store.setLoading(true)
    try {
      const res: any = await workoutService.generatePlan()
      const plan = unwrap(res)?.plan || unwrap(res)
      store.setActivePlan(plan)
      return plan
    } catch (err: any) {
      throw new Error(err?.message || 'Failed to generate plan')
    } finally {
      store.setLoading(false)
    }
  }

  const submitWorkoutLog = async (logData: object) => {
    try {
      const res: any = await workoutService.logWorkout(logData)
      return unwrap(res)?.log || unwrap(res)
    } catch (err: any) {
      throw new Error(err?.message)
    }
  }

  return {
    ...store,
    fetchActivePlan,
    fetchTodaysWorkout,
    generatePlan,
    submitWorkoutLog,
  }
}

export default useWorkout
