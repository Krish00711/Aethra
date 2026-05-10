import React, { useEffect, useState, useCallback } from 'react'
import {
  View, Text, StyleSheet, TouchableOpacity,
  ActivityIndicator, FlatList, ScrollView,
} from 'react-native'
import { useRouter } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import Svg, { Circle } from 'react-native-svg'
import { SafeAreaView } from 'react-native-safe-area-context'
import * as Haptics from 'expo-haptics'
import Toast from 'react-native-toast-message'
import { useDietStore, useAuthStore } from '../../src/store'
import dietService from '../../src/services/dietService'
import SectionHeader from '../../src/components/ui/SectionHeader'
import EmptyState from '../../src/components/ui/EmptyState'
import SkeletonLoader from '../../src/components/common/SkeletonLoader'

// ─── Types ────────────────────────────────────────────────────────────────────

interface FoodItem {
  foodName?: string
  name?: string
  calories?: number
  protein?: number
  carbs?: number
  fat?: number
  quantity?: number
  unit?: string
}

interface Meal {
  mealType?: string
  name?: string
  time?: string
  totalCalories?: number
  calories?: number
  totalProtein?: number
  totalCarbs?: number
  totalFat?: number
  estimatedCost?: number
  foods?: FoodItem[]
  items?: FoodItem[]
  logged?: boolean
}

// ─── Constants ────────────────────────────────────────────────────────────────

const MEAL_META: Record<string, { icon: string; label: string; time: string }> = {
  breakfast:      { icon: '🌅', label: 'Breakfast',      time: '8:00 AM' },
  mid_morning:    { icon: '🍎', label: 'Mid Morning',     time: '11:00 AM' },
  lunch:          { icon: '☀️', label: 'Lunch',           time: '1:00 PM' },
  evening_snack:  { icon: '🌤', label: 'Evening Snack',   time: '5:00 PM' },
  dinner:         { icon: '🌙', label: 'Dinner',          time: '8:00 PM' },
}

const WATER_TARGET = 2500

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getMealKey(meal: Meal): string {
  const raw = (meal.mealType ?? meal.name ?? '').toLowerCase().replace(/\s+/g, '_')
  if (raw.includes('breakfast'))     return 'breakfast'
  if (raw.includes('mid') || raw.includes('morning')) return 'mid_morning'
  if (raw.includes('lunch'))         return 'lunch'
  if (raw.includes('evening') || raw.includes('snack')) return 'evening_snack'
  if (raw.includes('dinner'))        return 'dinner'
  return raw
}

function getMealCal(meal: Meal): number {
  return meal.totalCalories ?? meal.calories ?? 0
}

function getMealFoods(meal: Meal): FoodItem[] {
  return meal.foods ?? meal.items ?? []
}

function isCurrentTime(timeStr: string): boolean {
  if (!timeStr) return false
  const now = new Date()
  const hours = now.getHours()
  
  // Extremely rough estimation just for UI flare
  if (timeStr.includes('AM')) {
    if (timeStr.includes('8') && hours >= 7 && hours <= 10) return true
    if (timeStr.includes('11') && hours >= 10 && hours <= 12) return true
  } else {
    if (timeStr.includes('1') && hours >= 12 && hours <= 15) return true
    if (timeStr.includes('5') && hours >= 15 && hours <= 18) return true
    if (timeStr.includes('8') && hours >= 18 && hours <= 22) return true
  }
  return false
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function MacroDonut({ p, c, f }: { p: number; c: number; f: number }) {
  const pCals = p * 4
  const cCals = c * 4
  const fCals = f * 9
  const total = pCals + cCals + fCals || 1
  
  const radius = 35
  const strokeWidth = 10
  const circumference = 2 * Math.PI * radius
  
  const pPct = pCals / total
  const cPct = cCals / total
  const fPct = fCals / total
  
  const pDash = pPct * circumference
  const cDash = cPct * circumference
  const fDash = fPct * circumference
  
  const cAngle = pPct * 360
  const fAngle = (pPct + cPct) * 360
  
  return (
    <View style={styles.donutContainer}>
      <Svg width="80" height="80" viewBox="0 0 80 80" style={{ transform: [{ rotate: '-90deg' }] }}>
        {/* Background track */}
        <Circle cx="40" cy="40" r={radius} stroke="#2C2C2E" strokeWidth={strokeWidth} fill="transparent" />
        
        {/* Protein (Blue) */}
        {pDash > 0 && <Circle cx="40" cy="40" r={radius} stroke="#54A0FF" strokeWidth={strokeWidth} fill="transparent" strokeDasharray={`${pDash} ${circumference}`} strokeLinecap="round" />}
        
        {/* Carbs (Orange) */}
        {cDash > 0 && <Circle cx="40" cy="40" r={radius} stroke="#FF9F43" strokeWidth={strokeWidth} fill="transparent" strokeDasharray={`${cDash} ${circumference}`} strokeLinecap="round" transform={`rotate(${cAngle} 40 40)`} />}
        
        {/* Fat (Red/Yellow) */}
        {fDash > 0 && <Circle cx="40" cy="40" r={radius} stroke="#FF3B30" strokeWidth={strokeWidth} fill="transparent" strokeDasharray={`${fDash} ${circumference}`} strokeLinecap="round" transform={`rotate(${fAngle} 40 40)`} />}
      </Svg>
    </View>
  )
}

function MacroCard({
  label, consumed, target, color,
}: {
  label: string; consumed: number; target: number; color: string
}) {
  const pct = target > 0 ? Math.min((consumed / target) * 100, 100) : 0
  return (
    <View style={[styles.macroCard, { borderTopColor: color }]}>
      <Text style={styles.macroValue}>{Math.round(consumed)}g</Text>
      <Text style={styles.macroLabel}>{label}</Text>
      {target > 0 && <Text style={styles.macroSub}>of {target}g</Text>}
      <View style={styles.macroBarTrack}>
        <View style={[styles.macroBarFill, { width: `${pct}%` as any, backgroundColor: color }]} />
      </View>
    </View>
  )
}

function MealCard({
  meal, onLogMeal, onMarkEaten, logging
}: {
  meal: Meal
  onLogMeal: () => void
  onMarkEaten: () => void
  logging: boolean
}) {
  const key = getMealKey(meal)
  const meta = MEAL_META[key] ?? { icon: '🍽️', label: meal.mealType ?? meal.name ?? 'Meal', time: meal.time ?? '' }
  const cal = getMealCal(meal)
  const foods = getMealFoods(meal)
  const isLogged = meal.logged ?? false
  const isNow = isCurrentTime(meta.time)

  return (
    <View style={styles.mealCard}>
      <View style={styles.mealTop}>
        <Text style={styles.mealTime}>{meta.icon}  {meal.time ?? meta.time}</Text>
        <Text style={styles.mealName}>{meta.label}</Text>
        <Text style={styles.mealCal}>{cal} kcal</Text>
      </View>

      <View style={styles.mealFoods}>
        {foods.slice(0, 2).map((f, i) => (
          <Text key={i} style={styles.foodText} numberOfLines={1}>
            • {f.foodName ?? f.name}
          </Text>
        ))}
        {foods.length > 2 && (
          <Text style={styles.foodMore}>+{foods.length - 2} more</Text>
        )}
      </View>

      <View style={{ flex: 1 }} />

      {/* STATUS AND ACTION */}
      <View style={styles.mealBottom}>
        <View style={styles.mealStatusRow}>
          {isLogged ? (
            <Text style={styles.statusLogged}>✓ Logged</Text>
          ) : isNow ? (
            <Text style={styles.statusNow}>● Now</Text>
          ) : (
            <Text style={styles.statusUpcoming}>Upcoming</Text>
          )}
        </View>

        {!isLogged ? (
          <View style={styles.mealActionRow}>
             <TouchableOpacity style={styles.logIconBtn} onPress={() => {
               Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
               onLogMeal()
             }} activeOpacity={0.8}>
                <Text style={styles.logIconText}>✎</Text>
             </TouchableOpacity>
             <TouchableOpacity style={styles.checkIconBtn} onPress={() => {
               Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
               onMarkEaten()
             }} disabled={logging} activeOpacity={0.8}>
                {logging ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.checkIconText}>✓</Text>}
             </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity style={styles.viewBtn} onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
            onLogMeal()
          }} activeOpacity={0.8}>
            <Text style={styles.viewBtnText}>View</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  )
}

// ─── Main Screen ──────────────────────────────────────────────────────────────

export default function DietTab() {
  const router = useRouter()

  // Store
  const activePlan    = useDietStore((s: any) => s.activePlan)
  const todaysMeals   = useDietStore((s: any) => s.todaysMeals)
  const setTodaysMeals = useDietStore((s: any) => s.setTodaysMeals)
  const todaysLog     = useDietStore((s: any) => s.todaysLog)
  const setTodaysLog  = useDietStore((s: any) => s.setTodaysLog)
  const setActivePlan = useDietStore((s: any) => s.setActivePlan)
  const waterIntakeMl = useDietStore((s: any) => s.waterIntakeMl)
  const logWater      = useDietStore((s: any) => s.logWater)
  const user          = useAuthStore((s: any) => s.user)

  // Local state
  const [loading, setLoading]           = useState(true)
  const [generatingPlan, setGeneratingPlan] = useState(false)
  const [loggingMeal, setLoggingMeal]   = useState<number | null>(null)

  // ── Fetch on mount ──────────────────────────────────────────────────────────
  const fetchData = useCallback(async () => {
    setLoading(true)
    const [mealsRes, logRes, planRes] = await Promise.allSettled([
      dietService.getTodaysMeals(),
      dietService.getTodaysLog(),
      dietService.getActivePlan(),
    ])

    if (mealsRes.status === 'fulfilled') {
      const d = mealsRes.value as any
      const meals = Array.isArray(d) ? d : (d?.meals ?? d?.data?.meals ?? [])
      setTodaysMeals(meals)
    }
    if (logRes.status === 'fulfilled') {
      const l = logRes.value as any
      const logObj = l?.dietLog?.log ?? l?.log ?? l?.dietLog ?? l
      setTodaysLog(logObj)
    }
    if (planRes.status === 'fulfilled') {
      const p = planRes.value as any
      setActivePlan(p?.plan ?? p?.data?.plan ?? p)
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    fetchData()
  }, [])

  // ── Derived values ──────────────────────────────────────────────────────────
  const log = todaysLog as any
  const plan = activePlan as any

  const consumed      = log?.totalCalories ?? 0
  const calorieTarget = plan?.dailyCalorieTarget ?? user?.calorieTarget ?? 2000

  const proteinConsumed = log?.totalProtein ?? 0
  const carbsConsumed   = log?.totalCarbs   ?? 0
  const fatConsumed     = log?.totalFat     ?? 0

  const proteinTarget = plan?.macros?.protein ?? 150
  const carbsTarget   = plan?.macros?.carbs   ?? 200
  const fatTarget     = plan?.macros?.fat     ?? 60

  const meals: Meal[] = Array.isArray(todaysMeals) ? todaysMeals : []
  const hasPlan = meals.length > 0

  // ── Handlers ────────────────────────────────────────────────────────────────
  const handleGeneratePlan = async () => {
    setGeneratingPlan(true)
    try {
      await dietService.generatePlan()
      await fetchData()
      Toast.show({ type: 'success', text1: 'Plan Generated! 🥗', text2: 'Your personalized meal plan is ready.' })
    } catch { 
      Toast.show({ type: 'error', text1: 'Generation Failed', text2: 'Could not generate plan.' })
    }
    setGeneratingPlan(false)
  }

  const handleAddWater = async (ml: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
    logWater(ml)  // optimistic
    Toast.show({ type: 'info', text1: `+${ml}ml Water Added 💧`, text2: 'Keep hydrating!' })
    try { await dietService.updateWater(waterIntakeMl + ml) } catch { /* silent */ }
  }

  const handleMarkEaten = async (meal: Meal, idx: number) => {
    setLoggingMeal(idx)
    try {
      const foods = getMealFoods(meal)
      await dietService.logMeal({
        mealType: meal.mealType ?? meal.name,
        time: new Date().toISOString(),
        foods: foods.map((f) => ({
          foodName: f.foodName ?? f.name ?? '',
          quantity: f.quantity ?? 1,
          unit: f.unit ?? 'serving',
          calories: f.calories ?? 0,
          protein: f.protein ?? 0,
          carbs: f.carbs ?? 0,
          fat: f.fat ?? 0,
        })),
      })
      // Refresh log
      const logRes = await dietService.getTodaysLog()
      setTodaysLog(logRes?.dietLog?.log ?? logRes)
      setTodaysMeals(meals.map((m, i) => i === idx ? { ...m, logged: true } : m))
      Toast.show({ type: 'success', text1: 'Meal Logged! 🍽️', text2: `${meal.name || meal.mealType} has been recorded.` })
    } catch { 
      Toast.show({ type: 'error', text1: 'Logging Failed', text2: 'Could not record meal.' })
    }
    setLoggingMeal(null)
  }

  const calPct = calorieTarget > 0 ? Math.min(consumed / calorieTarget, 1) * 100 : 0
  const waterPct = Math.min((waterIntakeMl / WATER_TARGET) * 100, 100)

  // ── Loading skeleton ────────────────────────────────────────────────────────
  if (loading) {
    return (
      <View style={[styles.container, { padding: 20 }]}>
        <SkeletonLoader width="100%" height={160} borderRadius={24} style={{ marginBottom: 20, marginTop: 60 }} />
        <SkeletonLoader width="100%" height={100} borderRadius={20} style={{ marginBottom: 20 }} />
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <SkeletonLoader width={140} height={120} borderRadius={16} />
          <SkeletonLoader width={140} height={120} borderRadius={16} />
        </View>
      </View>
    )
  }

  // ── Render ──────────────────────────────────────────────────────────────────
  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar style="light" backgroundColor="#000000" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        
        {/* ── Page header ── */}
        <View style={styles.pageHeader}>
          <Text style={styles.pageTitle}>Nutrition</Text>
          <Text style={styles.pageDate}>
            {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}
          </Text>
        </View>

        {/* ── CALORIE SECTION ── */}
        <View style={styles.calorieCard}>
          <View style={styles.calorieRow}>
            <View style={styles.calorieLeft}>
              <Text style={styles.intakeLabel}>Today's Intake</Text>
              <Text style={styles.calBigNumber}>{Math.round(consumed)}</Text>
              <Text style={styles.calTarget}>/ {calorieTarget} kcal</Text>
              
              <Text style={styles.calProgressText}>{Math.round(calPct)}% of daily goal</Text>
              <View style={styles.calProgressBarTrack}>
                 <View style={[styles.calProgressBarFill, { width: `${calPct}%` }]} />
              </View>
            </View>

            <View style={styles.calorieRight}>
              <MacroDonut p={proteinConsumed} c={carbsConsumed} f={fatConsumed} />
            </View>
          </View>
        </View>

        {/* ── MACRO CARDS ROW ── */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.macroScroll}>
          <MacroCard label="Protein" consumed={proteinConsumed} target={proteinTarget} color="#54A0FF" />
          <MacroCard label="Carbs"   consumed={carbsConsumed}   target={carbsTarget}   color="#FF9F43" />
          <MacroCard label="Fat"     consumed={fatConsumed}     target={fatTarget}     color="#FF3B30" />
        </ScrollView>

        {/* ── WATER ROW ── */}
        <View style={styles.waterCard}>
          <View style={styles.waterHeader}>
            <Text style={styles.waterLabel}>💧 Water</Text>
            <Text style={styles.waterValue}>{waterIntakeMl.toLocaleString()} ml</Text>
          </View>
          <View style={styles.waterBarTrack}>
            <View style={[styles.waterBarFill, { width: `${waterPct}%` }]} />
          </View>
          <View style={styles.waterBtns}>
            {[250, 500, 1000].map((ml) => (
              <TouchableOpacity key={ml} style={styles.waterAddBtn} onPress={() => handleAddWater(ml)} activeOpacity={0.8}>
                <Text style={styles.waterAddBtnText}>+{ml >= 1000 ? '1L' : `${ml}`}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* ── MEALS SECTION ── */}
        {!hasPlan ? (
          <View style={{ paddingHorizontal: 20 }}>
            <EmptyState 
              icon="🥗"
              title="No meal plan yet"
              subtitle="Generate a personalized meal plan based on your goals."
              btnText={generatingPlan ? "Generating..." : "Generate Plan"}
              onPressBtn={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
                handleGeneratePlan()
              }}
            />
          </View>
        ) : (
          <View style={styles.mealsSection}>
            <View style={{ paddingHorizontal: 20 }}>
              <SectionHeader title="Today's Meals" onSeeAll={() => {}} />
            </View>
            <FlatList
              horizontal
              showsHorizontalScrollIndicator={false}
              data={meals}
              keyExtractor={(_, i) => String(i)}
              contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 20 }}
              renderItem={({ item, index }) => (
                <MealCard
                  meal={item}
                  onLogMeal={() => router.push({ pathname: '/diet/log' as any, params: { mealType: item.mealType ?? item.name } })}
                  onMarkEaten={() => handleMarkEaten(item, index)}
                  logging={loggingMeal === index}
                />
              )}
            />
          </View>
        )}

      </ScrollView>

      {/* ── BOTTOM BUTTONS ── */}
      <View style={styles.bottomBtnsRow}>
        <TouchableOpacity style={styles.bottomBtn} onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
          router.push('/diet/log' as any)
        }} activeOpacity={0.85}>
          <Text style={styles.bottomBtnText}>+ Log Food</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.bottomBtn} onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
          router.push('/diet/grocery' as any)
        }} activeOpacity={0.85}>
          <Text style={styles.bottomBtnText}>🛒 Grocery</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  )
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000000' },
  scrollContent: { paddingBottom: 100 },

  pageHeader: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 16 },
  pageTitle: { fontSize: 32, fontFamily: 'Poppins_800ExtraBold', color: '#FFFFFF' },
  pageDate: { fontSize: 13, fontFamily: 'Poppins_500Medium', color: '#8E8E93', marginTop: 2 },

  // Calorie Card
  calorieCard: { backgroundColor: '#1C1C1E', borderRadius: 24, padding: 24, marginHorizontal: 16, marginBottom: 20 },
  calorieRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  calorieLeft: { flex: 1 },
  calorieRight: { paddingLeft: 16 },
  intakeLabel: { fontFamily: 'Poppins_700Bold', fontSize: 13, color: '#FF6B00', marginBottom: 8 },
  calBigNumber: { fontFamily: 'Poppins_900Black', fontSize: 48, color: '#FFFFFF', lineHeight: 52 },
  calTarget: { fontFamily: 'Poppins_600SemiBold', fontSize: 16, color: '#8E8E93', marginBottom: 16 },
  calProgressText: { fontFamily: 'Poppins_500Medium', fontSize: 12, color: '#FFFFFF', marginBottom: 6 },
  calProgressBarTrack: { width: 140, height: 4, backgroundColor: '#2C2C2E', borderRadius: 2 },
  calProgressBarFill: { height: 4, backgroundColor: '#FF6B00', borderRadius: 2 },
  donutContainer: { width: 80, height: 80 },

  // Macro Cards
  macroScroll: { paddingHorizontal: 16, paddingBottom: 24, gap: 12 },
  macroCard: { width: 140, backgroundColor: '#1C1C1E', borderRadius: 16, padding: 16, borderTopWidth: 4 },
  macroValue: { fontFamily: 'Poppins_800ExtraBold', fontSize: 24, color: '#FFFFFF' },
  macroLabel: { fontFamily: 'Poppins_600SemiBold', fontSize: 13, color: '#8E8E93', marginTop: 4 },
  macroSub: { fontFamily: 'Poppins_500Medium', fontSize: 11, color: '#48484A', marginTop: 2 },
  macroBarTrack: { height: 4, backgroundColor: '#2C2C2E', borderRadius: 2, marginTop: 12 },
  macroBarFill: { height: 4, borderRadius: 2 },

  // Water Row
  waterCard: { backgroundColor: '#1C1C1E', borderRadius: 20, padding: 20, marginHorizontal: 16, marginBottom: 32 },
  waterHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  waterLabel: { fontFamily: 'Poppins_700Bold', fontSize: 16, color: '#FFFFFF' },
  waterValue: { fontFamily: 'Poppins_800ExtraBold', fontSize: 16, color: '#54A0FF' },
  waterBarTrack: { height: 6, backgroundColor: '#2C2C2E', borderRadius: 3, marginBottom: 16 },
  waterBarFill: { height: 6, backgroundColor: '#54A0FF', borderRadius: 3 },
  waterBtns: { flexDirection: 'row', gap: 12 },
  waterAddBtn: { flex: 1, backgroundColor: '#2C2C2E', borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
  waterAddBtnText: { fontFamily: 'Poppins_700Bold', fontSize: 13, color: '#8E8E93' },

  // Meals Section
  mealsSection: { marginBottom: 20 },
  
  mealCard: { width: 200, height: 230, backgroundColor: '#1C1C1E', borderRadius: 20, padding: 16, marginRight: 12, flexDirection: 'column' },
  mealTop: { marginBottom: 12 },
  mealTime: { fontFamily: 'Poppins_600SemiBold', fontSize: 12, color: '#8E8E93', marginBottom: 6 },
  mealName: { fontFamily: 'Poppins_800ExtraBold', fontSize: 18, color: '#FFFFFF' },
  mealCal: { fontFamily: 'Poppins_800ExtraBold', fontSize: 22, color: '#FF6B00', marginTop: 4 },
  
  mealFoods: { flex: 1 },
  foodText: { fontFamily: 'Poppins_500Medium', fontSize: 13, color: '#8E8E93', marginBottom: 4 },
  foodMore: { fontFamily: 'Poppins_600SemiBold', fontSize: 12, color: '#48484A', marginTop: 2 },

  mealBottom: { marginTop: 'auto' },
  mealStatusRow: { marginBottom: 10 },
  statusLogged: { fontFamily: 'Poppins_700Bold', fontSize: 12, color: '#34C759' },
  statusNow: { fontFamily: 'Poppins_700Bold', fontSize: 12, color: '#FF6B00' },
  statusUpcoming: { fontFamily: 'Poppins_600SemiBold', fontSize: 12, color: '#48484A' },
  
  mealActionRow: { flexDirection: 'row', gap: 8 },
  logIconBtn: { flex: 1, backgroundColor: '#2C2C2E', borderRadius: 10, paddingVertical: 10, alignItems: 'center' },
  logIconText: { fontFamily: 'Poppins_700Bold', color: '#8E8E93', fontSize: 14 },
  checkIconBtn: { flex: 1, backgroundColor: '#FF6B00', borderRadius: 10, paddingVertical: 10, alignItems: 'center' },
  checkIconText: { fontFamily: 'Poppins_800ExtraBold', color: '#FFFFFF', fontSize: 14 },
  viewBtn: { backgroundColor: '#2C2C2E', borderRadius: 10, paddingVertical: 10, alignItems: 'center' },
  viewBtnText: { fontFamily: 'Poppins_700Bold', color: '#8E8E93', fontSize: 13 },

  // Bottom Buttons
  bottomBtnsRow: { position: 'absolute', bottom: 20, left: 16, right: 16, flexDirection: 'row', gap: 12 },
  bottomBtn: { flex: 1, backgroundColor: '#1C1C1E', borderRadius: 16, paddingVertical: 16, alignItems: 'center', borderWidth: 1, borderColor: '#2C2C2E' },
  bottomBtnText: { fontFamily: 'Poppins_700Bold', fontSize: 14, color: '#FFFFFF' },
})
