import api from './api'

export const progressService = {
  getOverview: () => api.get('/progress/overview'),

  logWeight: (weight: number, notes?: string) => api.post('/progress/weight', { weight, notes }),

  logMeasurements: (data: object) => api.post('/progress/measurements', data),

  getWeightHistory: (period: '7d' | '30d' | '90d' | 'all') => api.get(`/progress/weight/history?period=${period}`),

  getStrengthProgress: (exerciseId: string) => api.get(`/progress/strength/${exerciseId}`),

  addProgressPhoto: (data: object) => api.post('/progress/photos', data),

  getPhotos: () => api.get('/progress/photos'),

  getPredictions: () => api.get('/progress/predictions'),
}

export default progressService
