import React, { useEffect, useState, useCallback, useRef } from 'react'
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  ActivityIndicator, Animated
} from 'react-native'
import { StatusBar } from 'expo-status-bar'
import { SafeAreaView } from 'react-native-safe-area-context'
import * as Haptics from 'expo-haptics'
import { LinearGradient } from 'expo-linear-gradient'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import Svg, { Circle } from 'react-native-svg'
import reviewService from '../../src/services/reviewService'

// ─── Types ────────────────────────────────────────────────────────────────────

interface WorkoutStats {
  planned: number
  completed: number
  completionRate: number
  totalMinutes: number
  averagePerformanceScore: number
}

interface DietStats {
  averageDailyCalories: number
  calorieTargetHitDays: number
  proteinTargetHitDays: number
  averageProtein: number
}

interface HabitStats {
  averageSleep: number
  averageSteps: number
  averageWaterMl: number
  bestHabit: string
  worstHabit: string
}

interface Review {
  _id: string
  weekStartDate: string
  weekEndDate: string
  overallScore: number
  workoutStats: WorkoutStats
  dietStats: DietStats
  habitStats: HabitStats
  weightChange: number
  startWeight?: number
  endWeight?: number
  aiSummary: string
  topAchievements: string[]
  areasToImprove: string[]
  nextWeekRecommendations: string[]
  motivationalMessage: string
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDateRange(start: string, end: string): string {
  const s = new Date(start)
  const e = new Date(end)
  const opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }
  return `${s.toLocaleDateString('en-IN', opts)} - ${e.toLocaleDateString('en-IN', opts)}`
}

function habitLabel(key?: string): string {
  if (!key) return 'None'
  const map: Record<string, string> = { sleep: '😴 Sleep', water: '💧 Water', steps: '👟 Steps' }
  return map[key] ?? key
}

// ─── Sub-components ───────────────────────────────────────────────────────────

const AnimatedCircle = Animated.createAnimatedComponent(Circle)

function CircularProgress({ score }: { score: number }) {
  const size = 100
  const strokeWidth = 8
  const radius = (size - strokeWidth) / 2
  const circumference = radius * 2 * Math.PI
  const animatedValue = useRef(new Animated.Value(0)).current

  useEffect(() => {
    animatedValue.setValue(0)
    Animated.timing(animatedValue, {
      toValue: score,
      duration: 1500,
      useNativeDriver: false,
    }).start()
  }, [score])

  const strokeDashoffset = animatedValue.interpolate({
    inputRange: [0, 100],
    outputRange: [circumference, 0]
  })

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size}>
        <Circle stroke="#2C2C2E" cx={size/2} cy={size/2} r={radius} strokeWidth={strokeWidth} fill="none" />
        <AnimatedCircle 
          stroke="#FF6B00" cx={size/2} cy={size/2} r={radius} 
          strokeWidth={strokeWidth} fill="none"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          transform={`rotate(-90 ${size/2} ${size/2})`}
        />
      </Svg>
      <View style={{ position: 'absolute' }}>
        <Text style={{ fontFamily: 'Poppins_700Bold', fontSize: 24, color: '#FFF' }}>{score}%</Text>
      </View>
    </View>
  )
}

// ─── Main Screen ──────────────────────────────────────────────────────────────

export default function ReviewIndexScreen() {
  const router = useRouter()

  const [reviews, setReviews]       = useState<Review[]>([])
  const [loading, setLoading]       = useState(true)
  const [generating, setGenerating] = useState(false)
  const [selectedIdx, setSelectedIdx] = useState(0)

  const fetchReviews = useCallback(async () => {
    setLoading(true)
    try {
      const res = await reviewService.getReviews() as any
      const list: Review[] = Array.isArray(res)
        ? res
        : (res?.reviews ?? res?.data ?? [])
      list.sort((a, b) => new Date(b.weekStartDate).getTime() - new Date(a.weekStartDate).getTime())
      setReviews(list)
    } catch { setReviews([]) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { fetchReviews() }, [])

  const handleGenerate = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
    setGenerating(true)
    try {
      const res = await reviewService.generateWeeklyReview() as any
      const review: Review = res?.review ?? res?.data ?? res
      setReviews((prev) => [review, ...prev])
      setSelectedIdx(0)
    } catch (e: any) {
      console.error('Generate review failed:', e?.message)
    } finally { setGenerating(false) }
  }

  const latest = reviews[0] ?? null
  const activeReview = reviews[selectedIdx] || latest

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <StatusBar style="light" backgroundColor="#000000" />
        <ActivityIndicator size="large" color="#FF6B00" />
      </View>
    )
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar style="light" backgroundColor="#000000" />

      {/* ── HEADER ── */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); router.back(); }} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={24} color="#FFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Weekly Review</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>

        {/* ── EMPTY STATE ── */}
        {!latest ? (
          <View style={styles.emptyState}>
            <LinearGradient colors={['#FF6B0020', '#FF8C3305']} style={styles.emptyCircle}>
              <Text style={{ fontSize: 40 }}>📋</Text>
            </LinearGradient>
            <Text style={styles.emptyTitle}>No Review Yet</Text>
            <Text style={styles.emptySub}>Your first review generates every Sunday.{'\n'}or generate one now</Text>
            
            <TouchableOpacity onPress={handleGenerate} disabled={generating} activeOpacity={0.8} style={{ marginTop: 32, width: '100%' }}>
              <LinearGradient colors={['#FF6B00', '#FF8C33']} style={styles.generateBtn}>
                {generating ? <ActivityIndicator color="#FFF" /> : <Text style={styles.generateBtnText}>Generate Now</Text>}
              </LinearGradient>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {/* ── WEEK SELECTOR ── */}
            {reviews.length > 1 && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 24, flexGrow: 0 }}>
                <View style={{ flexDirection: 'row', gap: 12 }}>
                  {reviews.map((r, i) => {
                    const active = selectedIdx === i
                    return (
                      <TouchableOpacity key={r._id} onPress={() => {
                        Haptics.selectionAsync()
                        setSelectedIdx(i)
                      }} style={[styles.weekPill, active && styles.weekPillActive]}>
                        <Text style={[styles.weekPillText, active && styles.weekPillTextActive]}>
                          {formatDateRange(r.weekStartDate, r.weekEndDate)}
                        </Text>
                      </TouchableOpacity>
                    )
                  })}
                </View>
              </ScrollView>
            )}

            {/* ── OVERALL SCORE CARD ── */}
            <LinearGradient colors={['#1C1C1E', '#2C2C2E']} style={styles.overallScoreCard}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View>
                  <Text style={{ fontFamily: 'Poppins_500Medium', fontSize: 16, color: '#8E8E93' }}>Week Score</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
                    <Text style={{ fontFamily: 'Poppins_900Black', fontSize: 64, color: '#FF6B00' }}>{activeReview.overallScore}</Text>
                    <Text style={{ fontFamily: 'Poppins_500Medium', fontSize: 20, color: '#8E8E93' }}>/100</Text>
                  </View>
                  <Text style={{ fontFamily: 'Poppins_400Regular', fontSize: 13, color: '#8E8E93' }}>
                    {formatDateRange(activeReview.weekStartDate, activeReview.weekEndDate)}
                  </Text>
                </View>
                <CircularProgress score={activeReview.overallScore} />
              </View>
            </LinearGradient>

            {/* ── STAT CARDS ROW ── */}
            <View style={{ flexDirection: 'row', gap: 12, marginBottom: 24 }}>
              <View style={styles.miniCard}>
                <Text style={styles.miniCardEmoji}>💪</Text>
                <Text style={styles.miniCardStat}>{activeReview.workoutStats?.completionRate ?? 0}% done</Text>
              </View>
              <View style={styles.miniCard}>
                <Text style={styles.miniCardEmoji}>🥗</Text>
                <Text style={styles.miniCardStat}>{activeReview.dietStats?.calorieTargetHitDays ?? 0} days on target</Text>
              </View>
              <View style={styles.miniCard}>
                <Text style={styles.miniCardEmoji}>✅</Text>
                <Text style={styles.miniCardStat}>{habitLabel(activeReview.habitStats?.bestHabit)}</Text>
              </View>
            </View>

            {/* ── TRAINING CARD ── */}
            <View style={styles.sectionCard}>
              <View style={styles.sectionCardHeader}>
                <Text style={styles.sectionCardTitle}>🏋️ Training</Text>
              </View>
              <Text style={{ fontFamily: 'Poppins_800ExtraBold', fontSize: 32, color: '#FFF' }}>
                {activeReview.workoutStats?.completed ?? 0} <Text style={{ color: '#8E8E93', fontSize: 24 }}>/ {activeReview.workoutStats?.planned ?? 0}</Text>
              </Text>
              <Text style={{ fontFamily: 'Poppins_400Regular', fontSize: 13, color: '#8E8E93', marginBottom: 16 }}>
                workouts completed
              </Text>
              <View style={styles.progressBarBg}>
                <Animated.View style={[styles.progressBarFill, { width: `${activeReview.workoutStats?.completionRate ?? 0}%` }]} />
              </View>
            </View>

            {/* ── NUTRITION CARD ── */}
            <View style={styles.sectionCard}>
              <Text style={styles.sectionCardTitle}>🥗 Nutrition</Text>
              <Text style={{ fontFamily: 'Poppins_400Regular', fontSize: 13, color: '#8E8E93', marginBottom: 16 }}>
                Avg {activeReview.dietStats?.averageDailyCalories ?? 0} kcal
              </Text>
              <View style={styles.barChartContainer}>
                {/* Mocked 7 bars varying around average for visual effect */}
                {[0.8, 0.9, 1.1, 1.0, 0.7, 1.2, 0.9].map((ratio, i) => (
                  <View key={i} style={styles.barChartCol}>
                    <View style={styles.barChartBg}>
                      <View style={[styles.barChartFill, { height: `${Math.min(ratio * 100, 100)}%` }]} />
                    </View>
                  </View>
                ))}
              </View>
            </View>

            {/* ── HABITS CARD ── */}
            <View style={styles.sectionCard}>
              <Text style={styles.sectionCardTitle}>✅ Habits</Text>
              <Text style={{ color: '#8E8E93', fontSize: 13, fontFamily: 'Poppins_400Regular', marginBottom: 16 }}>
                Best: {habitLabel(activeReview.habitStats?.bestHabit)} • Worst: {habitLabel(activeReview.habitStats?.worstHabit)}
              </Text>
              <View style={{ flexDirection: 'row', gap: 16 }}>
                <View style={{ flex: 1, backgroundColor: '#2C2C2E', padding: 12, borderRadius: 12 }}>
                  <Text style={{ color: '#8E8E93', fontSize: 12, fontFamily: 'Poppins_500Medium' }}>Avg Sleep</Text>
                  <Text style={{ color: '#FFF', fontSize: 18, fontFamily: 'Poppins_700Bold' }}>{activeReview.habitStats?.averageSleep ?? 0}h</Text>
                </View>
                <View style={{ flex: 1, backgroundColor: '#2C2C2E', padding: 12, borderRadius: 12 }}>
                  <Text style={{ color: '#8E8E93', fontSize: 12, fontFamily: 'Poppins_500Medium' }}>Avg Steps</Text>
                  <Text style={{ color: '#FFF', fontSize: 18, fontFamily: 'Poppins_700Bold' }}>{(activeReview.habitStats?.averageSteps ?? 0).toLocaleString()}</Text>
                </View>
              </View>
            </View>

            {/* ── BODY CARD ── */}
            <View style={styles.sectionCard}>
              <Text style={styles.sectionCardTitle}>⚖️ Body Changes</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
                <Text style={{ fontSize: 32, fontFamily: 'Poppins_700Bold', color: '#FFF', marginRight: 12 }}>
                  {activeReview.weightChange > 0 ? '+' : ''}{activeReview.weightChange ?? 0} kg
                </Text>
                <Ionicons 
                  name={activeReview.weightChange > 0 ? "trending-up" : activeReview.weightChange < 0 ? "trending-down" : "remove"} 
                  size={28} 
                  color={activeReview.weightChange <= 0 ? '#34C759' : '#FF3B30'} 
                />
              </View>
              {activeReview.startWeight != null && activeReview.endWeight != null && (
                <Text style={{ color: '#8E8E93', fontSize: 14, fontFamily: 'Poppins_400Regular', marginTop: 4 }}>
                  {activeReview.startWeight} kg → {activeReview.endWeight} kg
                </Text>
              )}
            </View>

            {/* ── AI SUMMARY CARD ── */}
            {!!activeReview.aiSummary && (
              <LinearGradient colors={['#FF6B00', '#FF8C33', '#FF6B00']} style={styles.aiBorder} start={{x:0, y:0}} end={{x:1, y:1}}>
                <View style={styles.aiInner}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                    <View style={styles.aiAvatar}><Text style={{fontSize: 16}}>🤖</Text></View>
                    <Text style={{ color: '#FFF', fontFamily: 'Poppins_700Bold', fontSize: 16, marginLeft: 10 }}>Aethra AI Analysis</Text>
                  </View>
                  <Text style={{ color: '#E0E0E0', fontFamily: 'Poppins_400Regular', fontSize: 15, lineHeight: 24 }}>
                    {activeReview.aiSummary}
                  </Text>
                </View>
              </LinearGradient>
            )}

            {/* ── ACHIEVEMENTS ── */}
            {activeReview.topAchievements && activeReview.topAchievements.length > 0 && (
              <View style={{ marginTop: 24 }}>
                <Text style={styles.sectionHeader}>🏆 This Week's Wins</Text>
                <View style={{ gap: 8 }}>
                  {activeReview.topAchievements.map((a, i) => (
                    <View key={i} style={styles.achievementRow}>
                      <View style={styles.achievementCheck}>
                        <Ionicons name="checkmark" size={14} color="#FF6B00" />
                      </View>
                      <Text style={styles.achievementText}>{a}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {/* ── RECOMMENDATIONS ── */}
            {activeReview.nextWeekRecommendations && activeReview.nextWeekRecommendations.length > 0 && (
              <View style={{ marginTop: 24 }}>
                <Text style={styles.sectionHeader}>💡 Next Week Focus</Text>
                <View style={{ gap: 12 }}>
                  {activeReview.nextWeekRecommendations.map((r, i) => (
                    <View key={i} style={styles.recRow}>
                      <Text style={styles.recNum}>0{i + 1}</Text>
                      <Text style={styles.recText}>{r}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {/* ── MOTIVATIONAL CARD ── */}
            {!!activeReview.motivationalMessage && (
              <LinearGradient colors={['#FF6B00', '#FF8C33']} style={styles.motivationCard}>
                <Text style={{ fontSize: 32, textAlign: 'center', marginBottom: 8 }}>💪</Text>
                <Text style={{ color: '#FFF', fontFamily: 'Poppins_700Bold', fontSize: 16, textAlign: 'center' }}>
                  "{activeReview.motivationalMessage}"
                </Text>
              </LinearGradient>
            )}

          </>
        )}

        <View style={{ height: 48 }} />
      </ScrollView>
    </SafeAreaView>
  )
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000000' },
  scrollContent: { padding: 20 },

  // Header
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingTop: 16, paddingBottom: 16,
    backgroundColor: '#000000',
  },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#1C1C1E', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 18, fontFamily: 'Poppins_700Bold', color: '#FFF' },

  // Empty State
  emptyState: { alignItems: 'center', justifyContent: 'center', paddingTop: 80 },
  emptyCircle: { width: 100, height: 100, borderRadius: 50, alignItems: 'center', justifyContent: 'center', marginBottom: 24 },
  emptyTitle: { color: '#FFF', fontSize: 24, fontFamily: 'Poppins_700Bold', marginBottom: 8 },
  emptySub: { color: '#8E8E93', fontSize: 14, fontFamily: 'Poppins_400Regular', textAlign: 'center' },
  generateBtn: { width: '100%', height: 56, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  generateBtnText: { color: '#FFF', fontSize: 16, fontFamily: 'Poppins_700Bold' },

  // Week Selector
  weekPill: { paddingVertical: 8, paddingHorizontal: 16, borderRadius: 20, backgroundColor: '#1C1C1E' },
  weekPillActive: { backgroundColor: '#FF6B00' },
  weekPillText: { color: '#8E8E93', fontSize: 14, fontFamily: 'Poppins_600SemiBold' },
  weekPillTextActive: { color: '#FFF' },

  // Score Card
  overallScoreCard: { borderRadius: 24, padding: 24, marginBottom: 24 },

  // Mini Cards
  miniCard: { flex: 1, backgroundColor: '#1C1C1E', borderRadius: 16, padding: 12, alignItems: 'center', justifyContent: 'center' },
  miniCardEmoji: { fontSize: 24, marginBottom: 8 },
  miniCardStat: { color: '#FFF', fontSize: 12, fontFamily: 'Poppins_600SemiBold', textAlign: 'center' },

  // Section Cards
  sectionCard: { backgroundColor: '#1C1C1E', borderRadius: 20, padding: 20, marginBottom: 16 },
  sectionCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  sectionCardTitle: { color: '#FFF', fontSize: 18, fontFamily: 'Poppins_700Bold' },
  
  progressBarBg: { height: 8, backgroundColor: '#2C2C2E', borderRadius: 4, overflow: 'hidden' },
  progressBarFill: { height: 8, backgroundColor: '#FF6B00', borderRadius: 4 },

  // Nutrition Chart
  barChartContainer: { flexDirection: 'row', justifyContent: 'space-between', height: 100, alignItems: 'flex-end', marginTop: 8 },
  barChartCol: { width: '10%', height: '100%', justifyContent: 'flex-end', alignItems: 'center' },
  barChartBg: { width: '100%', height: '100%', backgroundColor: '#2C2C2E', borderRadius: 4, justifyContent: 'flex-end', overflow: 'hidden' },
  barChartFill: { width: '100%', backgroundColor: '#FF6B00', borderRadius: 4 },

  // AI Card
  aiBorder: { borderRadius: 20, padding: 2, marginBottom: 24 },
  aiInner: { backgroundColor: '#1C1C1E', borderRadius: 18, padding: 20 },
  aiAvatar: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#FF6B00', alignItems: 'center', justifyContent: 'center' },

  // Achievements
  sectionHeader: { color: '#FFF', fontSize: 20, fontFamily: 'Poppins_700Bold', marginBottom: 16 },
  achievementRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FF6B0010', borderRadius: 12, padding: 12 },
  achievementCheck: { width: 24, height: 24, borderRadius: 12, backgroundColor: '#FF6B0020', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  achievementText: { color: '#E0E0E0', fontSize: 15, fontFamily: 'Poppins_500Medium', flex: 1 },

  // Recommendations
  recRow: { flexDirection: 'row', alignItems: 'flex-start' },
  recNum: { color: '#FF6B00', fontSize: 18, fontFamily: 'Poppins_800ExtraBold', marginRight: 12, marginTop: 2 },
  recText: { color: '#E0E0E0', fontSize: 15, fontFamily: 'Poppins_400Regular', flex: 1, lineHeight: 22 },

  // Motivation
  motivationCard: { borderRadius: 20, padding: 24, marginTop: 32 },
})
