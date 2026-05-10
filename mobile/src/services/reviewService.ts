import api from './api'

export const reviewService = {
  getReviews: () => api.get('/review/all'),

  getLatestReview: () => api.get('/review/latest'),

  generateWeeklyReview: () => api.post('/review/generate', {}),
}

export default reviewService
