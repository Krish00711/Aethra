import React, { useEffect, useState } from 'react'
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
} from 'react-native'
import { useRouter } from 'expo-router'
import colors from '../../src/theme/colors'
import Button from '../../src/components/ui/Button'
import { useWorkoutStore } from '../../src/store'
import workoutService from '../../src/services/workoutService'

// ─── Types ────────────────────────────────────────────────────────────────────

type Difficulty = 'Beginner' | 'Intermediate' | 'Advanced'

interface BodyweightExercise {
  id: string
  name: string
  sets: number
  reps: string
  restSeconds: number
  muscleGroup: string
  equipment: 'none' | 'mat'
  difficulty: Difficulty[]
  tips: string[]
}

// ─── Exercise Data ─────────────────────────────────────────────────────────────

const UPPER_BODY: BodyweightExercise[] = [
  {
    id: 'push-ups',
    name: 'Push Ups',
    sets: 3,
    reps: '10–15',
    restSeconds: 60,
    muscleGroup: 'Chest / Triceps',
    equipment: 'none',
    difficulty: ['Beginner', 'Intermediate', 'Advanced'],
    tips: [
      'Keep your body in a straight line from head to heels — no sagging hips.',
      'Lower your chest to within an inch of the floor for full range of motion.',
      'Tuck your elbows at roughly 45° from your torso, not flared out wide.',
    ],
  },
  {
    id: 'diamond-push-ups',
    name: 'Diamond Push Ups',
    sets: 3,
    reps: '8–12',
    restSeconds: 60,
    muscleGroup: 'Triceps / Inner Chest',
    equipment: 'none',
    difficulty: ['Intermediate', 'Advanced'],
    tips: [
      'Form a diamond shape with your thumbs and index fingers directly under your chest.',
      'Keep your elbows close to your body throughout the movement.',
      'If too difficult, drop to your knees while maintaining a straight torso.',
    ],
  },
  {
    id: 'pike-push-ups',
    name: 'Pike Push Ups',
    sets: 3,
    reps: '8–10',
    restSeconds: 60,
    muscleGroup: 'Shoulders',
    equipment: 'none',
    difficulty: ['Intermediate', 'Advanced'],
    tips: [
      'Form an inverted V with your hips high; the more vertical your torso, the more shoulder work.',
      'Lower the crown of your head toward the floor between your hands.',
      'Push through your palms and fully extend your arms at the top.',
    ],
  },
  {
    id: 'tricep-dips',
    name: 'Tricep Dips (Chair)',
    sets: 3,
    reps: '10–15',
    restSeconds: 60,
    muscleGroup: 'Triceps',
    equipment: 'none',
    difficulty: ['Beginner', 'Intermediate', 'Advanced'],
    tips: [
      'Keep your back close to the chair and your elbows pointing straight back.',
      'Lower until your upper arms are parallel to the floor — don\'t go deeper.',
      'Straighten your legs for more difficulty; bend them for an easier variation.',
    ],
  },
  {
    id: 'superman',
    name: 'Superman Hold',
    sets: 3,
    reps: '12 reps / 2 sec hold',
    restSeconds: 45,
    muscleGroup: 'Lower Back / Glutes',
    equipment: 'mat',
    difficulty: ['Beginner', 'Intermediate', 'Advanced'],
    tips: [
      'Lie face down and simultaneously lift your arms, chest, and legs off the floor.',
      'Squeeze your glutes and lower back at the top of each rep.',
      'Keep your neck neutral — don\'t crane your head up.',
    ],
  },
  {
    id: 'reverse-snow-angels',
    name: 'Reverse Snow Angels',
    sets: 3,
    reps: '15',
    restSeconds: 45,
    muscleGroup: 'Upper Back / Rear Delts',
    equipment: 'mat',
    difficulty: ['Beginner', 'Intermediate'],
    tips: [
      'Lie face down with arms at your sides, palms facing down.',
      'Lift your arms and sweep them overhead in a wide arc, keeping them off the floor.',
      'Squeeze your shoulder blades together throughout the movement.',
    ],
  },
]

const LOWER_BODY: BodyweightExercise[] = [
  {
    id: 'bw-squats',
    name: 'Bodyweight Squats',
    sets: 3,
    reps: '15–20',
    restSeconds: 60,
    muscleGroup: 'Quads / Glutes',
    equipment: 'none',
    difficulty: ['Beginner', 'Intermediate', 'Advanced'],
    tips: [
      'Stand feet shoulder-width apart, toes slightly turned out.',
      'Sit back and down, keeping your chest up and knees tracking over your toes.',
      'Drive through your heels to stand; squeeze your glutes at the top.',
    ],
  },
  {
    id: 'jump-squats',
    name: 'Jump Squats',
    sets: 3,
    reps: '10–12',
    restSeconds: 60,
    muscleGroup: 'Quads / Glutes / Calves',
    equipment: 'none',
    difficulty: ['Intermediate', 'Advanced'],
    tips: [
      'Squat to parallel, then explode upward as high as possible.',
      'Land softly with bent knees to absorb impact — never land stiff-legged.',
      'Use your arms to generate momentum on the way up.',
    ],
  },
  {
    id: 'lunges',
    name: 'Forward Lunges',
    sets: 3,
    reps: '10 each leg',
    restSeconds: 60,
    muscleGroup: 'Quads / Glutes',
    equipment: 'none',
    difficulty: ['Beginner', 'Intermediate', 'Advanced'],
    tips: [
      'Step forward far enough so your front shin stays vertical at the bottom.',
      'Lower your back knee toward the floor without letting it slam down.',
      'Keep your torso upright — don\'t lean forward over your front knee.',
    ],
  },
  {
    id: 'reverse-lunges',
    name: 'Reverse Lunges',
    sets: 3,
    reps: '10 each leg',
    restSeconds: 60,
    muscleGroup: 'Glutes / Hamstrings',
    equipment: 'none',
    difficulty: ['Beginner', 'Intermediate'],
    tips: [
      'Step backward and lower your back knee toward the floor.',
      'Keep your front foot flat and your front knee directly over your ankle.',
      'Push through your front heel to return to standing.',
    ],
  },
  {
    id: 'glute-bridges',
    name: 'Glute Bridges',
    sets: 3,
    reps: '15–20',
    restSeconds: 45,
    muscleGroup: 'Glutes / Hamstrings',
    equipment: 'mat',
    difficulty: ['Beginner', 'Intermediate', 'Advanced'],
    tips: [
      'Lie on your back, feet flat on the floor hip-width apart.',
      'Drive through your heels and squeeze your glutes hard at the top.',
      'Hold the top position for 2 seconds before lowering slowly.',
    ],
  },
  {
    id: 'donkey-kicks',
    name: 'Donkey Kicks',
    sets: 3,
    reps: '15 each leg',
    restSeconds: 45,
    muscleGroup: 'Glutes',
    equipment: 'mat',
    difficulty: ['Beginner', 'Intermediate'],
    tips: [
      'Start on all fours with a neutral spine — don\'t arch your lower back.',
      'Kick one leg back and up, keeping the knee bent at 90°.',
      'Squeeze your glute at the top and avoid rotating your hips.',
    ],
  },
]

const CORE_EXERCISES: BodyweightExercise[] = [
  {
    id: 'plank-bw',
    name: 'Plank',
    sets: 3,
    reps: '30–60 sec',
    restSeconds: 60,
    muscleGroup: 'Core',
    equipment: 'mat',
    difficulty: ['Beginner', 'Intermediate', 'Advanced'],
    tips: [
      'Keep your body in a straight line — hips neither sagging nor piked up.',
      'Squeeze your glutes and quads; the plank is a full-body tension exercise.',
      'Breathe steadily; don\'t hold your breath.',
    ],
  },
  {
    id: 'side-plank',
    name: 'Side Plank',
    sets: 3,
    reps: '30 sec each side',
    restSeconds: 45,
    muscleGroup: 'Obliques',
    equipment: 'mat',
    difficulty: ['Intermediate', 'Advanced'],
    tips: [
      'Stack your feet or stagger them for balance; keep your hips lifted.',
      'Your body should form a straight diagonal line from head to feet.',
      'Reach your top arm toward the ceiling to increase the challenge.',
    ],
  },
  {
    id: 'mountain-climbers',
    name: 'Mountain Climbers',
    sets: 3,
    reps: '30 sec',
    restSeconds: 45,
    muscleGroup: 'Core / Cardio',
    equipment: 'none',
    difficulty: ['Beginner', 'Intermediate', 'Advanced'],
    tips: [
      'Start in a high plank; drive your knees toward your chest alternately.',
      'Keep your hips level — don\'t let them bounce up and down.',
      'The faster you go, the more cardiovascular demand; slow it down for core focus.',
    ],
  },
  {
    id: 'bicycle-crunches',
    name: 'Bicycle Crunches',
    sets: 3,
    reps: '20 total',
    restSeconds: 45,
    muscleGroup: 'Abs / Obliques',
    equipment: 'mat',
    difficulty: ['Beginner', 'Intermediate', 'Advanced'],
    tips: [
      'Bring your elbow to the opposite knee while extending the other leg.',
      'Don\'t pull on your neck — keep your hands lightly behind your ears.',
      'Rotate from your torso, not just your elbow.',
    ],
  },
  {
    id: 'leg-raises',
    name: 'Lying Leg Raises',
    sets: 3,
    reps: '12–15',
    restSeconds: 60,
    muscleGroup: 'Lower Abs',
    equipment: 'mat',
    difficulty: ['Intermediate', 'Advanced'],
    tips: [
      'Keep your lower back pressed into the floor throughout the movement.',
      'Lower your legs slowly — stop just before they touch the floor.',
      'If your lower back arches, bend your knees slightly to reduce the lever arm.',
    ],
  },
  {
    id: 'dead-bug',
    name: 'Dead Bug',
    sets: 3,
    reps: '10 each side',
    restSeconds: 45,
    muscleGroup: 'Deep Core',
    equipment: 'mat',
    difficulty: ['Beginner', 'Intermediate'],
    tips: [
      'Lie on your back, arms pointing to the ceiling, knees bent at 90°.',
      'Slowly lower the opposite arm and leg toward the floor while keeping your lower back flat.',
      'Exhale as you lower; the key is keeping your spine neutral throughout.',
    ],
  },
]

const CARDIO_EXERCISES: BodyweightExercise[] = [
  {
    id: 'jumping-jacks',
    name: 'Jumping Jacks',
    sets: 3,
    reps: '30 sec',
    restSeconds: 30,
    muscleGroup: 'Full Body / Cardio',
    equipment: 'none',
    difficulty: ['Beginner', 'Intermediate', 'Advanced'],
    tips: [
      'Land softly on the balls of your feet to reduce joint impact.',
      'Keep your core engaged and arms fully extended overhead.',
      'Maintain a steady rhythm — consistency beats speed.',
    ],
  },
  {
    id: 'high-knees',
    name: 'High Knees',
    sets: 3,
    reps: '30 sec',
    restSeconds: 30,
    muscleGroup: 'Hip Flexors / Cardio',
    equipment: 'none',
    difficulty: ['Beginner', 'Intermediate', 'Advanced'],
    tips: [
      'Drive your knees up to hip height with each step.',
      'Pump your arms in opposition to your legs for balance and speed.',
      'Stay on the balls of your feet — don\'t flat-foot it.',
    ],
  },
  {
    id: 'burpees',
    name: 'Burpees',
    sets: 3,
    reps: '8–10',
    restSeconds: 60,
    muscleGroup: 'Full Body / Cardio',
    equipment: 'none',
    difficulty: ['Intermediate', 'Advanced'],
    tips: [
      'From standing: squat down, place hands on floor, jump feet back to plank, do a push-up, jump feet forward, then jump up.',
      'Modify by stepping instead of jumping if needed.',
      'Focus on smooth transitions between each phase rather than raw speed.',
    ],
  },
  {
    id: 'jump-rope',
    name: 'Jump Rope (Imaginary)',
    sets: 3,
    reps: '45 sec',
    restSeconds: 30,
    muscleGroup: 'Calves / Cardio',
    equipment: 'none',
    difficulty: ['Beginner', 'Intermediate'],
    tips: [
      'Mimic the wrist rotation of a real jump rope while hopping on the balls of your feet.',
      'Keep hops small — just enough to clear an imaginary rope.',
      'Stay light on your feet and maintain a consistent rhythm.',
    ],
  },
  {
    id: 'box-steps',
    name: 'Box Steps',
    sets: 3,
    reps: '40 steps',
    restSeconds: 30,
    muscleGroup: 'Legs / Cardio',
    equipment: 'none',
    difficulty: ['Beginner'],
    tips: [
      'Step up onto a sturdy surface (stair, box, or bench) one foot at a time.',
      'Drive through your heel as you step up to engage the glutes.',
      'Alternate your leading foot each set.',
    ],
  },
]

// ─── Weekly Plan ───────────────────────────────────────────────────────────────

const WEEKLY_PLAN = [
  { day: 'Mon', focus: 'Upper Body', emoji: '💪', exercises: UPPER_BODY },
  { day: 'Tue', focus: 'Lower Body', emoji: '🦵', exercises: LOWER_BODY },
  { day: 'Wed', focus: 'Core & Cardio', emoji: '🔥', exercises: [...CORE_EXERCISES, ...CARDIO_EXERCISES.slice(0, 2)] },
  { day: 'Thu', focus: 'Full Body', emoji: '⚡', exercises: [UPPER_BODY[0], LOWER_BODY[0], CORE_EXERCISES[0], CARDIO_EXERCISES[0]] },
  { day: 'Fri', focus: 'Upper Body', emoji: '💪', exercises: UPPER_BODY },
  { day: 'Sat', focus: 'Lower Body', emoji: '🦵', exercises: LOWER_BODY },
  { day: 'Sun', focus: 'Active Rest', emoji: '🧘', exercises: [] },
]

const QUICK_15: BodyweightExercise[] = [
  UPPER_BODY[0],   // Push Ups
  LOWER_BODY[0],   // Bodyweight Squats
  CORE_EXERCISES[0], // Plank
  CARDIO_EXERCISES[1], // High Knees
  LOWER_BODY[4],   // Glute Bridges
]

const DIFFICULTY_COLORS: Record<Difficulty, string> = {
  Beginner: colors.primary,
  Intermediate: colors.primary,
  Advanced: colors.error,
}

// ─── Component ─────────────────────────────────────────────────────────────────

export default function HomeDashboard() {
  const router = useRouter()
  const startSession = useWorkoutStore((s: any) => s.startSession)
  const todaysWorkout = useWorkoutStore((s: any) => s.todaysWorkout)
  const workoutHistory = useWorkoutStore((s: any) => s.workoutHistory)
  const setHistory = useWorkoutStore((s: any) => s.setHistory)

  const dayOfWeek = new Date().getDay()
  const planIndex = dayOfWeek === 0 ? 6 : dayOfWeek - 1
  const todayPlan = WEEKLY_PLAN[planIndex]

  const [difficulty, setDifficulty] = useState<Difficulty>('Intermediate')
  const [expandedExercise, setExpandedExercise] = useState<string | null>(null)

  // Fetch real workout history on mount
  useEffect(() => {
    workoutService.getHistory(1, 5).then((res: any) => {
      const logs = res?.logs ?? res?.data?.logs ?? res?.data ?? []
      if (Array.isArray(logs) && logs.length > 0) setHistory(logs)
    }).catch(() => {})
  }, [])

  // If real today's workout exists for home mode, use its exercises; else use static plan
  const realExercises = todaysWorkout?.exercises
  const useRealData = !!(realExercises?.length)

  const filteredExercises: BodyweightExercise[] = useRealData
    ? realExercises.map((ex: any): BodyweightExercise => ({
        id: ex.id ?? ex._id ?? ex.exerciseId ?? String(Math.random()),
        name: ex.name ?? ex.exerciseName ?? 'Exercise',
        sets: ex.sets ?? 3,
        reps: String(ex.reps ?? '10'),
        restSeconds: ex.restTime ?? ex.restSeconds ?? 60,
        muscleGroup: Array.isArray(ex.muscleGroups) ? ex.muscleGroups.join(', ') : ex.muscleGroup ?? '—',
        equipment: 'none',
        difficulty: ['Beginner', 'Intermediate', 'Advanced'],
        tips: ex.formTips ?? ex.tips ?? [],
      }))
    : todayPlan.exercises.filter((ex) => ex.difficulty.includes(difficulty))

  const isRestDay = todaysWorkout?.isRestDay ?? todayPlan.focus === 'Active Rest'
  const focusLabel = todaysWorkout?.focus ?? todayPlan.focus
  const focusEmoji = todayPlan.emoji

  // Real recent sessions from store, fall back to empty (no fake data)
  const recentSessions = workoutHistory?.length
    ? workoutHistory.slice(-5).reverse().map((log: any) => ({
        date: log?.date ? new Date(log.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '—',
        focus: log?.focus ?? log?.planType ?? 'Workout',
        duration: log?.durationMinutes ? `${log.durationMinutes} min` : '—',
      }))
    : []

  const equipmentNeeded = filteredExercises.some((e) => e.equipment === 'mat')
    ? 'Mat only'
    : 'No equipment'

  const handleStartWorkout = () => {
    startSession({ exercises: filteredExercises.map((e) => ({ ...e, id: e.id })), mode: 'home' })
    router.push('/workout/active')
  }

  const handleQuick15 = () => {
    startSession({ exercises: QUICK_15.map((e) => ({ ...e, id: e.id })), mode: 'home' })
    router.push('/workout/active')
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.push('/(tabs)/workout')} style={styles.backBtn}>
          <Text style={styles.backArrow}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>🏠 Home Workout</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Today's Card */}
      <View style={styles.todayCard}>
        <View style={styles.todayTop}>
          <View>
            <Text style={styles.todayLabel}>TODAY'S WORKOUT</Text>
            <Text style={styles.todayFocus}>
              {focusEmoji} {focusLabel}
            </Text>
            <Text style={styles.todayMeta}>
              {filteredExercises.length} exercises · {equipmentNeeded}
            </Text>
          </View>
          <View style={styles.equipBadge}>
            <Text style={styles.equipIcon}>{equipmentNeeded === 'Mat only' ? '🧘' : '✊'}</Text>
            <Text style={styles.equipText}>{useRealData ? 'AI PLAN' : equipmentNeeded}</Text>
          </View>
        </View>

        {/* Difficulty Selector — only show when using static data */}
        {!useRealData && (
          <View style={styles.diffRow}>
            {(['Beginner', 'Intermediate', 'Advanced'] as Difficulty[]).map((d) => (
              <TouchableOpacity
                key={d}
                onPress={() => setDifficulty(d)}
                style={[styles.diffChip, difficulty === d && { backgroundColor: DIFFICULTY_COLORS[d] }]}
              >
                <Text style={[styles.diffLabel, difficulty === d && { color: '#fff' }]}>{d}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {isRestDay ? (
          <Text style={styles.restNote}>Light stretching, a walk, or yoga today. Let your body recover.</Text>
        ) : (
          <View style={styles.buttonRow}>
            <Button title="▶  Start Workout" onPress={handleStartWorkout} fullWidth style={{ flex: 1, marginRight: 8 }} />
            <Button title="⚡ Quick 15" onPress={handleQuick15} variant="secondary" style={{ flex: 1 }} />
          </View>
        )}
      </View>

      {/* Quick 15 Info */}
      <View style={styles.quickInfo}>
        <Text style={styles.quickInfoText}>
          ⚡ Quick 15 — 5 exercises, 3 sets each, ~15 min, no equipment needed
        </Text>
      </View>

      {/* Exercise List */}
      {!isRestDay && (
        <>
          <Text style={styles.sectionTitle}>Today's Exercises</Text>
          {filteredExercises.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyText}>No exercises match this difficulty for today. Try a different level.</Text>
            </View>
          ) : (
            filteredExercises.map((ex) => {
              const isExpanded = expandedExercise === ex.id
              return (
                <View key={ex.id} style={styles.exerciseCard}>
                  <TouchableOpacity
                    onPress={() => setExpandedExercise(isExpanded ? null : ex.id)}
                    style={styles.exerciseRow}
                    activeOpacity={0.7}
                  >
                    <View style={styles.exerciseLeft}>
                      <Text style={styles.exerciseName}>{ex.name}</Text>
                      <Text style={styles.exerciseMeta}>{ex.muscleGroup}</Text>
                    </View>
                    <View style={styles.exerciseRight}>
                      <Text style={styles.exerciseSets}>{ex.sets} × {ex.reps}</Text>
                      <Text style={styles.exerciseRest}>{ex.restSeconds}s rest</Text>
                      {!useRealData && (
                        <View style={[styles.diffDot, { backgroundColor: DIFFICULTY_COLORS[difficulty] }]} />
                      )}
                      <Text style={styles.expandIcon}>{isExpanded ? '▲' : '▼'}</Text>
                    </View>
                  </TouchableOpacity>
                  {isExpanded && ex.tips.length > 0 && (
                    <View style={styles.tipsContainer}>
                      <Text style={styles.tipsTitle}>Form Tips</Text>
                      {ex.tips.map((tip, i) => (
                        <View key={i} style={styles.tipRow}>
                          <Text style={styles.tipBullet}>{i + 1}.</Text>
                          <Text style={styles.tipText}>{tip}</Text>
                        </View>
                      ))}
                    </View>
                  )}
                </View>
              )
            })
          )}
        </>
      )}

      {/* Weekly Plan */}
      <Text style={styles.sectionTitle}>Weekly Plan</Text>
      {WEEKLY_PLAN.map((day, i) => {
        const isToday = i === planIndex
        return (
          <View key={day.day} style={[styles.weekRow, isToday && styles.weekRowToday]}>
            <View style={styles.weekDayCol}>
              <Text style={[styles.weekDay, isToday && { color: colors.primary }]}>{day.day}</Text>
              {isToday && <Text style={styles.todayTag}>Today</Text>}
            </View>
            <Text style={styles.weekEmoji}>{day.emoji}</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.weekFocus}>{day.focus}</Text>
              <Text style={styles.weekCount}>
                {day.exercises.length > 0 ? `${day.exercises.length} exercises` : 'Rest & recover'}
              </Text>
            </View>
          </View>
        )
      })}

      {/* Recent Sessions — real data from API */}
      {recentSessions.length > 0 && (
        <>
          <Text style={styles.sectionTitle}>Recent Sessions</Text>
          {recentSessions.map((s: any, i: number) => (
            <View key={i} style={styles.sessionRow}>
              <View>
                <Text style={styles.sessionDate}>{s.date}</Text>
                <Text style={styles.sessionFocus}>{s.focus}</Text>
              </View>
              <Text style={styles.sessionDuration}>⏱ {s.duration}</Text>
            </View>
          ))}
        </>
      )}

      <View style={{ height: 48 }} />
    </ScrollView>
  )
}

// ─── Styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { paddingBottom: 48 },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 56,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backBtn: { width: 40, height: 40, justifyContent: 'center' },
  backArrow: { fontSize: 22, color: colors.textPrimary },
  headerTitle: { fontSize: 18, fontWeight: '700', color: colors.textPrimary },

  todayCard: {
    margin: 16,
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.primary + '55',
  },
  todayTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  todayLabel: { fontSize: 11, letterSpacing: 1.5, color: colors.textMuted, marginBottom: 4 },
  todayFocus: { fontSize: 26, fontWeight: '800', color: colors.textPrimary },
  todayMeta: { color: colors.textSecondary, marginTop: 4, fontSize: 13 },
  equipBadge: {
    backgroundColor: colors.primary + '22',
    borderRadius: 10,
    padding: 10,
    alignItems: 'center',
  },
  equipIcon: { fontSize: 20 },
  equipText: { color: colors.primary, fontSize: 10, fontWeight: '700', marginTop: 2 },
  restNote: { color: colors.textSecondary, fontSize: 14, lineHeight: 20 },

  diffRow: {
    flexDirection: 'row',
    marginBottom: 14,
    backgroundColor: colors.surfaceHighlight,
    borderRadius: 10,
    padding: 4,
  },
  diffChip: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
  },
  diffLabel: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },

  buttonRow: { flexDirection: 'row' },

  quickInfo: {
    marginHorizontal: 16,
    marginBottom: 8,
    backgroundColor: colors.primary + '18',
    borderRadius: 10,
    padding: 10,
  },
  quickInfoText: { color: colors.primary, fontSize: 12 },

  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
    marginHorizontal: 16,
    marginTop: 20,
    marginBottom: 10,
  },

  emptyState: {
    marginHorizontal: 16,
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
  },
  emptyText: { color: colors.textSecondary, textAlign: 'center', lineHeight: 20 },

  exerciseCard: {
    marginHorizontal: 16,
    marginBottom: 8,
    backgroundColor: colors.surface,
    borderRadius: 12,
    overflow: 'hidden',
  },
  exerciseRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 14,
  },
  exerciseLeft: { flex: 1, marginRight: 12 },
  exerciseName: { fontSize: 15, fontWeight: '600', color: colors.textPrimary },
  exerciseMeta: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  exerciseRight: { alignItems: 'flex-end' },
  exerciseSets: { fontSize: 15, fontWeight: '700', color: colors.primary },
  exerciseRest: { fontSize: 11, color: colors.textMuted, marginTop: 2 },
  diffDot: { width: 6, height: 6, borderRadius: 3, marginTop: 4 },
  expandIcon: { fontSize: 10, color: colors.textMuted, marginTop: 4 },

  tipsContainer: {
    backgroundColor: colors.surfaceHighlight,
    padding: 14,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  tipsTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
    letterSpacing: 1,
    marginBottom: 8,
  },
  tipRow: { flexDirection: 'row', marginBottom: 6 },
  tipBullet: { color: colors.primary, fontWeight: '700', marginRight: 6, width: 16 },
  tipText: { flex: 1, color: colors.textSecondary, fontSize: 13, lineHeight: 18 },

  weekRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginBottom: 6,
    backgroundColor: colors.surface,
    borderRadius: 10,
  },
  weekRowToday: {
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.primary + '11',
  },
  weekDayCol: { width: 44 },
  weekDay: { fontSize: 14, fontWeight: '700', color: colors.textPrimary },
  todayTag: { fontSize: 9, color: colors.primary, fontWeight: '700', marginTop: 1 },
  weekEmoji: { fontSize: 20, marginRight: 12 },
  weekFocus: { fontSize: 14, fontWeight: '600', color: colors.textPrimary },
  weekCount: { fontSize: 12, color: colors.textMuted, marginTop: 2 },

  sessionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  sessionDate: { color: colors.textPrimary, fontWeight: '600', fontSize: 14 },
  sessionFocus: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  sessionDuration: { color: colors.textSecondary, fontSize: 13 },
})
