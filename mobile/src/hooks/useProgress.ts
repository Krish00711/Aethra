import { useProgressStore } from '../store'
import { progressService } from '../services/progressService'

export const useProgress = () => {
  const store = useProgressStore()

  const fetchOverview = async () => {
    store.setLoading(true)
    try {
      const res: any = await progressService.getOverview()
      const payload = (res && (res.data ?? res))
      store.setOverview(payload)
    } finally {
      store.setLoading(false)
    }
  }

  const fetchWeightHistory = async (
    period: '7d' | '30d' | '90d' | 'all' = '30d'
  ) => {
    try {
      const res: any = await progressService.getWeightHistory(period)
      const payload = (res && (res.data ?? res))
      store.setWeightHistory(payload)
    } catch {}
  }

  const addWeight = async (weight: number, notes?: string) => {
    try {
      const res: any = await progressService.logWeight(weight, notes)
      const payload = (res && (res.data ?? res))
      store.addWeightEntry(payload)
    } catch {}
  }

  const fetchPredictions = async () => {
    store.setLoading(true)
    try {
      const res: any = await progressService.getPredictions()
      const payload = (res && (res.data ?? res))
      store.setPredictions(payload)
    } finally {
      store.setLoading(false)
    }
  }

  return {
    ...store,
    fetchOverview,
    fetchWeightHistory,
    addWeight,
    fetchPredictions,
  }
}

export default useProgress
