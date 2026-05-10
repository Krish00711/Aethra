import api from './api'
import { WorkoutPlan, DayWorkout, WorkoutLog } from '../types'

export const workoutService = {
  generatePlan: async () => {
    try {
      const res = await api.post('/workouts/generate')
      return res
    } catch (err: any) {
      if (err.message?.includes('503')) {
        throw new Error(
          'AI service is offline. Start it with: uvicorn app.main:app --reload'
        )
      }
      throw err
    }
  },

  getActivePlan: () => api.get('/workouts/active'),

  getTodaysWorkout: () => api.get('/workouts/today'),

  getLazyWorkout: () => api.get('/workouts/lazy'),

  logWorkout: (logData: Partial<WorkoutLog>) => api.post('/workouts/log', logData),

  getHistory: (page = 1, limit = 10) => api.get(`/workouts/history?page=${page}&limit=${limit}`),

  getWorkoutLog: (logId: string) => api.get(`/workouts/log/${logId}`),

  adaptPlan: (adaptationData: object) => api.put('/workouts/adapt', adaptationData),
}

export default workoutService
