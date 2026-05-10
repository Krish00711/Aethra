import { useDietStore } from '../store'
import { dietService } from '../services/dietService'

export const useDiet = () => {
  const store = useDietStore()

  const fetchTodaysMeals = async () => {
    store.setLoading(true)
    try {
      const [mealsRes, logRes]: any = await Promise.all([
        dietService.getTodaysMeals(),
        dietService.getTodaysLog(),
      ])
      const meals = (mealsRes && (mealsRes.data ?? mealsRes))
      const log = (logRes && (logRes.data ?? logRes))
      store.setTodaysMeals(meals)
      store.setTodaysLog(log)
      if (log?.waterIntakeMl) {
        store.setWaterTarget(log.calorieTarget)
      }
    } catch {} 
    finally {
      store.setLoading(false)
    }
  }

  const generatePlan = async () => {
    store.setLoading(true)
    try {
      const res: any = await dietService.generatePlan()
      const payload = (res && (res.data ?? res))
      store.setActivePlan(payload)
      return payload
    } finally {
      store.setLoading(false)
    }
  }

  const addWater = async (ml: number) => {
    try {
      await dietService.updateWater(ml)
      store.logWater(ml)
    } catch {}
  }

  return { ...store, fetchTodaysMeals, generatePlan, addWater }
}

export default useDiet
