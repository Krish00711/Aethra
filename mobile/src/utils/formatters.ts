// ─── TIME ──────────────────────────────────────────────
export const formatSeconds = (seconds: number): string => {
  const m = Math.floor(seconds / 60).toString().padStart(2, '0')
  const s = (seconds % 60).toString().padStart(2, '0')
  return `${m}:${s}`
}

export const formatDuration = (minutes: number): string => {
  if (minutes < 60) return `${minutes} min`
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return m > 0 ? `${h}h ${m}min` : `${h}h`
}

export const getGreeting = (): string => {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

export const formatDate = (date: string | Date): string => {
  return new Date(date).toLocaleDateString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric',
  })
}

export const formatShortDate = (date: string | Date): string => {
  return new Date(date).toLocaleDateString('en-IN', {
    day: 'numeric', month: 'short',
  })
}

export const getDayName = (date?: Date): string => {
  return (date || new Date()).toLocaleDateString('en-IN', {
    weekday: 'long',
  }).toLowerCase()
}

// ─── NUMBERS ──────────────────────────────────────────
export const formatWeight = (kg: number): string =>
  `${kg.toFixed(1)} kg`

export const formatCalories = (cal: number): string =>
  `${Math.round(cal)} kcal`

export const formatMacro = (grams: number): string =>
  `${Math.round(grams)}g`

export const formatCurrency = (inr: number): string =>
  `₹${Math.round(inr)}`

export const formatBMI = (bmi: number): {
  value: string
  category: string
  color: string
} => {
  const value = bmi.toFixed(1)
  if (bmi < 18.5)
    return { value, category: 'Underweight', color: '#54A0FF' }
  if (bmi < 25)
    return { value, category: 'Normal', color: '#4CAF82' }
  if (bmi < 30)
    return { value, category: 'Overweight', color: '#FF9F43' }
  return { value, category: 'Obese', color: '#FF6B6B' }
}

export const formatPercentage = (value: number,
                                  total: number): number => {
  if (total === 0) return 0
  return Math.min(Math.round((value / total) * 100), 100)
}

// ─── FITNESS ──────────────────────────────────────────
export const formatGoal = (goal: string): string => {
  const map: Record<string, string> = {
    fat_loss: 'Fat Loss',
    muscle_gain: 'Muscle Gain',
    recomposition: 'Recomposition',
    endurance: 'Endurance',
    flexibility: 'Flexibility',
    general_fitness: 'General Fitness',
  }
  return map[goal] || goal
}

export const formatLevel = (level: string): string => {
  const map: Record<string, string> = {
    beginner: 'Beginner',
    intermediate: 'Intermediate',
    advanced: 'Advanced',
  }
  return map[level] || level
}

export const formatDietType = (type: string): string => {
  const map: Record<string, string> = {
    veg: '🥗 Vegetarian',
    non_veg: '🍗 Non-Veg',
    jain: '🌿 Jain',
    vegan: '🌱 Vegan',
  }
  return map[type] || type
}

export const calculateBMI = (
  weightKg: number,
  heightCm: number
): number => {
  const heightM = heightCm / 100
  return parseFloat((weightKg / (heightM * heightM)).toFixed(1))
}
