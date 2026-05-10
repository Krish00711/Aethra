import api from './api'

export const dietService = {
  generatePlan: () => api.post('/diet/generate'),

  getActivePlan: () => api.get('/diet/active'),

  getTodaysMeals: () => api.get('/diet/today'),

  logMeal: (mealData: object) => api.post('/diet/log', mealData),

  getTodaysLog: () => api.get('/diet/log/today'),

  getHistory: (page = 1, limit = 10) => api.get(`/diet/history?page=${page}&limit=${limit}`),

  getGroceryList: () => api.get('/diet/grocery'),

  updateWater: (ml: number) => api.put('/diet/water', { ml }),

  searchFoods: (query: string, dietType?: string, mealType?: string) => {
    const params = new URLSearchParams({ q: query })
    if (dietType) params.append('dietType', dietType)
    if (mealType) params.append('mealType', mealType)
    return api.get(`/diet/foods/search?${params.toString()}`)
  },
}

export default dietService
