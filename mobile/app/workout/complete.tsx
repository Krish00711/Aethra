import React, { useEffect, useRef, useState } from 'react'
import {
  View, Text, StyleSheet, Animated, ScrollView,
  TouchableOpacity, StatusBar, Share
} from 'react-native'
import { useRouter } from 'expo-router'
import { useWorkoutStore } from '../../src/store/workoutStore'
import colors from '../../src/theme/colors'
import AchievementModal, { Achievement } from '../../src/components/ui/AchievementModal'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  if (m === 0) return `${s}s`
  if (s === 0) return `${m} min`
  return `${m} min ${s}s`
}

function formatVolume(kg: number): string {
  if (kg >= 1000) return `${(kg / 1000).toFixed(1)}t`
  return `${Math.round(kg)} kg`
}

// ─── Main Screen ──────────────────────────────────────────────────────────────

export default function WorkoutComplete() {
  const router = useRouter()

  // Read the last completed session — endSession() pushes it to workoutHistory
  const workoutHistory = useWorkoutStore((s: any) => s.workoutHistory)
  const session = workoutHistory?.[workoutHistory.length - 1] ?? null

  const scale = useRef(new Animated.Value(0)).current

  // Achievement state
  const [showAchievement, setShowAchievement] = useState(false)
  const [currentAchievement, setAchievement] = useState<Achievement | null>(null)
  const [hasChecked, setHasChecked] = useState(false)

  useEffect(() => {
    Animated.spring(scale, {
      toValue: 1, useNativeDriver: true, speed: 12, bounciness: 8,
    }).start()
  }, [])

  // ── Derive stats from real session ──────────────────────────────────────────
  const elapsedSeconds: number = session?.elapsedSeconds ?? 0
  const totalVolumeKg: number  = session?.totalVolumeKg  ?? 0

  // Count total completed sets across all exercises
  const totalSets: number = (session?.exercises ?? []).reduce(
    (sum: number, ex: any) => sum + (ex.completedSets?.length ?? 0), 0
  )

  // Build per-exercise summary
  const exerciseSummary: { name: string; sets: number; bestWeight: number }[] =
    (session?.exercises ?? []).map((ex: any) => {
      const name = ex.name ?? ex.exerciseName ?? ex.exerciseId ?? 'Exercise'
      const sets = ex.completedSets?.length ?? 0
      const bestWeight = (ex.completedSets ?? []).reduce(
        (max: number, s: any) => Math.max(max, s.weight ?? 0), 0
      )
      return { name, sets, bestWeight }
    }).filter((e: any) => e.sets > 0)

  // Estimate calories: ~5 kcal/min as a conservative estimate when not provided
  const estimatedCalories = session?.totalCaloriesBurned
    ?? Math.round((elapsedSeconds / 60) * 5)

  // Performance score from log if available, else derive from completion
  const performanceScore = session?.performanceScore ?? null

  const aiNotes: string | null = session?.aiNotes ?? null

  // ── Achievement Trigger ──
  useEffect(() => {
    if (hasChecked || !session) return
    setHasChecked(true)

    const totalWorkouts = workoutHistory?.length || 1

    if (totalWorkouts === 1) {
      setAchievement({
        title: "First Workout",
        description: "You've completed your first workout! Keep pushing your limits!",
        icon: "🏋️",
        type: "workout",
        value: "1st Workout"
      })
      setShowAchievement(true)
    } else if (totalWorkouts === 10) {
      setAchievement({
        title: "Consistency",
        description: "10 workouts completed! You're building a strong habit.",
        icon: "🔥",
        type: "streak",
        value: "10 Workouts"
      })
      setShowAchievement(true)
    } else if (totalWorkouts === 50) {
      setAchievement({
        title: "Half Century",
        description: "50 workouts! You're an unstoppable force.",
        icon: "🏆",
        type: "workout",
        value: "50 Workouts"
      })
      setShowAchievement(true)
    } else if (totalVolumeKg > 1000) {
      setAchievement({
        title: "Heavy Lifter",
        description: "You moved over 1,000kg in a single session!",
        icon: "🏆",
        type: "pr",
        value: "1,000+ kg"
      })
      setShowAchievement(true)
    }
  }, [session, hasChecked, workoutHistory, totalVolumeKg])

  const handleShare = async () => {
    try {
      await Share.share({
        message: `I just earned the ${currentAchievement?.title} achievement on Aethra! ${currentAchievement?.value} 🚀`
      })
    } catch (error) {}
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <StatusBar barStyle="light-content" />

      {/* ── Hero ── */}
      <View style={styles.heroSection}>
        <Animated.View style={[styles.heroBadge, { transform: [{ scale }] }]}>
          <Text style={styles.heroEmoji}>🎉</Text>
        </Animated.View>
        <Text style={styles.heroTitle}>Workout Complete!</Text>
        <Text style={styles.heroSub}>
          {elapsedSeconds > 0
            ? `You trained for ${formatDuration(elapsedSeconds)}`
            : 'Great work today!'}
        </Text>
      </View>

      {/* ── Stats grid ── */}
      <View style={styles.statsGrid}>
        <View style={styles.statCard}>
          <Text style={styles.statEmoji}>⏱</Text>
          <Text style={styles.statValue}>{elapsedSeconds > 0 ? formatDuration(elapsedSeconds) : '—'}</Text>
          <Text style={styles.statLabel}>Duration</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statEmoji}>🔥</Text>
          <Text style={styles.statValue}>{estimatedCalories > 0 ? estimatedCalories : '—'}</Text>
          <Text style={styles.statLabel}>Calories</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statEmoji}>💪</Text>
          <Text style={styles.statValue}>{totalVolumeKg > 0 ? formatVolume(totalVolumeKg) : '—'}</Text>
          <Text style={styles.statLabel}>Volume</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statEmoji}>✅</Text>
          <Text style={styles.statValue}>{totalSets > 0 ? totalSets : '—'}</Text>
          <Text style={styles.statLabel}>Sets</Text>
        </View>
      </View>

      {/* Performance score */}
      {performanceScore != null && (
        <View style={styles.scoreCard}>
          <Text style={styles.scoreLabel}>Performance Score</Text>
          <Text style={styles.scoreValue}>{performanceScore}<Text style={styles.scoreMax}>/100</Text></Text>
        </View>
      )}

      {/* ── AI feedback ── */}
      {!!aiNotes && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>🤖 AI Feedback</Text>
          <Text style={styles.cardText}>{aiNotes}</Text>
        </View>
      )}

      {/* ── Exercise breakdown ── */}
      {exerciseSummary.length > 0 && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Exercises Completed</Text>
          {exerciseSummary.map((ex, i) => (
            <View key={i} style={[styles.exerciseRow, i > 0 && styles.exerciseRowBorder]}>
              <View style={{ flex: 1 }}>
                <Text style={styles.exerciseName}>{ex.name}</Text>
                <Text style={styles.exerciseMeta}>{ex.sets} set{ex.sets !== 1 ? 's' : ''}</Text>
              </View>
              {ex.bestWeight > 0 && (
                <Text style={styles.exerciseBest}>Best: {ex.bestWeight}kg</Text>
              )}
            </View>
          ))}
        </View>
      )}

      {/* No session data fallback */}
      {!session && (
        <View style={styles.card}>
          <Text style={styles.cardText}>
            Session data not available. Your workout was saved successfully.
          </Text>
        </View>
      )}

      {/* ── Actions ── */}
      <View style={styles.actionsRow}>
        <TouchableOpacity
          style={styles.homeBtn}
          onPress={() => router.replace('/(tabs)/home' as any)}
          activeOpacity={0.85}
        >
          <Text style={styles.homeBtnText}>Back to Home</Text>
        </TouchableOpacity>
      </View>

      <View style={{ height: 40 }} />
      
      {/* ── Achievement Modal ── */}
      <AchievementModal
        visible={showAchievement}
        achievement={currentAchievement}
        onClose={() => setShowAchievement(false)}
        onShare={handleShare}
      />
    </ScrollView>
  )
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16 },

  // Hero
  heroSection: { alignItems: 'center', paddingVertical: 32 },
  heroBadge: {
    width: 120, height: 120, borderRadius: 60,
    backgroundColor: colors.primary,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: colors.primary, shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5, shadowRadius: 24, elevation: 12,
  },
  heroEmoji: { fontSize: 52 },
  heroTitle: { fontSize: 26, fontWeight: '800', color: colors.textPrimary, marginTop: 16 },
  heroSub: { fontSize: 15, color: colors.textSecondary, marginTop: 6 },

  // Stats
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 12 },
  statCard: {
    width: '47%', backgroundColor: colors.surface, borderRadius: 14,
    padding: 16, alignItems: 'center',
  },
  statEmoji: { fontSize: 24, marginBottom: 6 },
  statValue: { fontSize: 22, fontWeight: '800', color: colors.textPrimary },
  statLabel: { fontSize: 12, color: colors.textMuted, marginTop: 4 },

  // Score
  scoreCard: {
    backgroundColor: colors.primary + '22', borderRadius: 14,
    borderWidth: 1.5, borderColor: colors.primary,
    padding: 16, alignItems: 'center', marginBottom: 12,
  },
  scoreLabel: { fontSize: 13, color: colors.primary, fontWeight: '700', marginBottom: 4 },
  scoreValue: { fontSize: 40, fontWeight: '800', color: colors.primary },
  scoreMax: { fontSize: 18, color: colors.primary + '88' },

  // Card
  card: { backgroundColor: colors.surface, borderRadius: 14, padding: 16, marginBottom: 12 },
  cardTitle: { fontSize: 15, fontWeight: '700', color: colors.textPrimary, marginBottom: 10 },
  cardText: { fontSize: 14, color: colors.textSecondary, lineHeight: 22 },

  // Exercise rows
  exerciseRow: { paddingVertical: 10, flexDirection: 'row', alignItems: 'center' },
  exerciseRowBorder: { borderTopWidth: 1, borderTopColor: colors.border },
  exerciseName: { fontSize: 14, fontWeight: '700', color: colors.textPrimary },
  exerciseMeta: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  exerciseBest: { fontSize: 13, fontWeight: '700', color: colors.primary },

  // Actions
  actionsRow: { marginTop: 8 },
  homeBtn: {
    backgroundColor: colors.primary, borderRadius: 14,
    paddingVertical: 15, alignItems: 'center',
  },
  homeBtnText: { color: '#fff', fontWeight: '800', fontSize: 16 },
})
