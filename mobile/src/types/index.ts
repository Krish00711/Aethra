// ─── AUTH ───────────────────────────────────────
export interface AuthTokens {
  accessToken: string
  refreshToken: string
}

export interface AuthResponse {
  user: User
  accessToken: string
}

// ─── USER ────────────────────────────────────────
export interface Injury {
  bodyPart: string
  severity: 'mild' | 'moderate' | 'severe'
  description?: string
}

export interface User {
  _id: string
  name: string
  email: string
  phone?: string
  avatar?: string
  gender: 'male' | 'female' | 'other'
  dateOfBirth: string
  age: number
  height: number
  weight: number
  targetWeight: number
  bmi: number
  fitnessGoal: FitnessGoal
  experienceLevel: ExperienceLevel
  workoutMode: WorkoutMode
  availableEquipment: string[]
  weeklyWorkoutDays: number
  sessionDuration: number
  dietType: DietType
  region: Region
  dailyFoodBudget: number
  allergies: string[]
  injuries: Injury[]
  currentStreak: number
  longestStreak: number
  totalWorkouts: number
  points: number
  badges: string[]
  isOnboardingComplete: boolean
  notificationsEnabled: boolean
  notificationTime: string
}

export type FitnessGoal =
  | 'fat_loss' | 'muscle_gain' | 'recomposition'
  | 'endurance' | 'flexibility' | 'general_fitness'

export type ExperienceLevel =
  | 'beginner' | 'intermediate' | 'advanced'

export type WorkoutMode = 'gym' | 'home' | 'both' | 'yoga' | 'zumba'

export type DietType = 'veg' | 'non_veg' | 'jain' | 'vegan'

export type Region =
  | 'north_indian' | 'south_indian' | 'east_indian'
  | 'west_indian' | 'pan_indian'

// ─── WORKOUT ─────────────────────────────────────
export interface Exercise {
  _id: string
  exerciseId: string
  name: string
  category: string
  muscleGroups: string[]
  equipment: string[]
  difficulty: ExperienceLevel
  instructions: string[]
  formTips: string[]
  caloriesBurnedPerMinute: number
  isBodyweight: boolean
  videoUrl?: string
  thumbnailUrl?: string
}

export interface WorkoutExercise {
  exercise: Exercise
  sets: number
  reps: string
  weight?: number
  duration?: number
  restTime: number
  notes?: string
  order: number
}

export interface DayWorkout {
  day: string
  isRestDay: boolean
  focus: string
  exercises: WorkoutExercise[]
  totalDuration?: number
  estimatedCalories?: number
}

export interface WorkoutPlan {
  _id: string
  userId: string
  planName: string
  planType: 'gym' | 'home' | 'yoga' | 'zumba' | 'hybrid'
  goal: string
  weeklySplit: DayWorkout[]
  totalWeeks: number
  currentWeek: number
  isActive: boolean
  generatedByAI: boolean
}

export interface SetData {
  setNumber: number
  reps: number
  weight: number
  duration?: number
  completed: boolean
  rpe?: number
}

export interface ExerciseSession {
  exerciseId: string
  exerciseName: string
  plannedSets: number
  completedSets: number
  setDetails: SetData[]
  personalRecord: boolean
}

export interface ActiveSession {
  startTime: Date
  exercises: ExerciseSession[]
  currentExerciseIndex: number
  currentSet: number
  isResting: boolean
  restTimeRemaining: number
  totalVolumeKg: number
  elapsedSeconds: number
}

export interface WorkoutLog {
  _id: string
  userId: string
  date: string
  status: 'completed' | 'skipped' | 'partial' | 'rest_day'
  durationMinutes: number
  completionPercentage: number
  totalVolumeKg: number
  totalCaloriesBurned: number
  performanceScore: number
  exercises: ExerciseSession[]
  moodBefore?: string
  moodAfter?: string
  aiNotes?: string
}

// ─── DIET ────────────────────────────────────────
export interface FoodItem {
  _id: string
  name: string
  calories: number
  protein: number
  carbs: number
  fat: number
  servingSize: number
  servingUnit: string
  costPerServing: number
}

export interface MealFood {
  food: FoodItem | string
  foodName?: string
  quantity: number
  unit: string
  calories: number
  protein: number
  carbs: number
  fat: number
}

export interface Meal {
  mealType: string
  time: string
  foods: MealFood[]
  totalCalories: number
  totalProtein: number
  totalCarbs: number
  totalFat: number
  estimatedCost?: number
}

export interface DietPlan {
  _id: string
  userId: string
  dailyCalorieTarget: number
  macros: {
    protein: number
    carbs: number
    fat: number
  }
  weeklyPlan: {
    day: string
    meals: Meal[]
    totalDailyCalories: number
    estimatedCost: number
  }[]
  groceryList: GroceryItem[]
  isActive: boolean
}

export interface GroceryItem {
  item: string
  quantity: string
  estimatedCost: number
  category: string
}

export interface DietLog {
  _id: string
  userId: string
  date: string
  meals: Meal[]
  totalCalories: number
  totalProtein: number
  totalCarbs: number
  totalFat: number
  calorieTarget: number
  waterIntakeMl: number
}

// ─── PROGRESS ────────────────────────────────────
export interface WeightPoint {
  date: string
  weight: number
  notes?: string
}

export interface StrengthPR {
  exerciseId: string
  exerciseName: string
  maxWeightKg: number
  maxReps: number
  date: string
  isCurrentPR: boolean
}

export interface Measurements {
  date: string
  chest?: number
  waist?: number
  hips?: number
  leftArm?: number
  rightArm?: number
  leftThigh?: number
  rightThigh?: number
}

export interface Prediction {
  predictedWeightAt30Days: number
  predictedWeightAt60Days: number
  predictedWeightAt90Days: number
  weeklyWeightData: { week: number; weight: number }[]
  strengthGainPercentage: number
  confidence: number
  message: string
  createdAt: string
}

export interface ProgressOverview {
  latestWeight: number
  bmi: number
  currentStreak: number
  totalWorkouts: number
  totalMinutes: number
  recentPRs: StrengthPR[]
  latestMeasurements: Measurements | null
  weeklyCompletion: boolean[]
}

// ─── HABITS ──────────────────────────────────────
export interface HabitLog {
  _id: string
  userId: string
  date: string
  sleep: {
    hoursSlept: number
    quality: 'poor' | 'fair' | 'good' | 'excellent'
    bedTime?: string
    wakeTime?: string
  }
  water: {
    targetMl: number
    consumedMl: number
    glassesCount: number
  }
  steps: {
    target: number
    achieved: number
  }
  screenTime: { hours: number }
  mood: 'very_bad' | 'bad' | 'neutral' | 'good' | 'very_good'
  stressLevel: number
  habitStreaks: {
    waterStreak: number
    sleepStreak: number
    stepsStreak: number
  }
}

// ─── CHAT ────────────────────────────────────────
export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
  timestamp: string
}

export interface ChatSession {
  _id: string
  sessionTitle: string
  messages: ChatMessage[]
  totalMessages: number
  createdAt: string
}

// ─── SOCIAL ──────────────────────────────────────
export interface SocialMatch {
  _id: string
  matchedUser: {
    _id: string
    name: string
    avatar?: string
    fitnessGoal: FitnessGoal
    experienceLevel: ExperienceLevel
  }
  matchScore: number
  matchReasons: string[]
  status: 'pending' | 'accepted' | 'declined'
}

// ─── API ─────────────────────────────────────────
export interface ApiResponse<T> {
  success: boolean
  message: string
  data: T
}

export interface PaginatedResponse<T> extends ApiResponse<T> {
  pagination: {
    page: number
    limit: number
    total: number
    pages: number
  }
}
// Shared TypeScript interfaces placeholder
export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}
