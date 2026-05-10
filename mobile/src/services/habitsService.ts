import api from './api'

export const habitsService = {
  getTodaysHabits: () => api.get('/habits/today'),

  updateHabit: (habitData: object) => api.put('/habits/update', habitData),

  getHistory: (days = 7) => api.get(`/habits/history?days=${days}`),
}

export default habitsService
