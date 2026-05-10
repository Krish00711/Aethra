import React, { useEffect, useState } from 'react'
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native'
import { useRouter } from 'expo-router'
import colors from '../../src/theme/colors'
import Button from '../../src/components/ui/Button'
import { useWorkoutStore } from '../../src/store'
import workoutService from '../../src/services/workoutService'

// ─── Types ────────────────────────────────────────────────────────────────────

interface Exercise {
  id: string
  name: string
  sets: number
  reps: string
  restSeconds: number
  muscleGroup: string
  equipment: string
  tips: string[]
}

// ─── Exercise Data ─────────────────────────────────────────────────────────────

const PUSH_EXERCISES: Exercise[] = [
  {
    id: 'bench-press',
    name: 'Barbell Bench Press',
    sets: 4,
    reps: '6–8',
    restSeconds: 120,
    muscleGroup: 'Chest',
    equipment: 'Barbell, Bench',
    tips: [
      'Retract your shoulder blades and keep them pinned to the bench throughout the lift.',
      'Lower the bar to your lower chest (nipple line), not your neck.',
      'Drive your feet into the floor and maintain a slight arch in your lower back.',
    ],
  },
  {
    id: 'incline-db-press',
    name: 'Incline Dumbbell Press',
    sets: 3,
    reps: '8–10',
    restSeconds: 90,
    muscleGroup: 'Upper Chest',
    equipment: 'Dumbbells, Incline Bench',
    tips: [
      'Set the bench to 30–45°; higher angles shift stress to the front delts.',
      'Keep your elbows at roughly 75° from your torso — not flared out wide.',
      'Squeeze the chest at the top without fully locking out the elbows.',
    ],
  },
  {
    id: 'shoulder-press',
    name: 'Overhead Shoulder Press',
    sets: 4,
    reps: '8–10',
    restSeconds: 90,
    muscleGroup: 'Shoulders',
    equipment: 'Barbell or Dumbbells',
    tips: [
      'Brace your core and glutes to prevent excessive lumbar extension.',
      'Press the bar in a slight arc — back behind the head at the bottom, straight up at the top.',
      'Keep your wrists stacked directly over your elbows throughout the movement.',
    ],
  },
  {
    id: 'tricep-pushdown',
    name: 'Cable Tricep Pushdown',
    sets: 3,
    reps: '10–12',
    restSeconds: 60,
    muscleGroup: 'Triceps',
    equipment: 'Cable Machine, Rope or Bar',
    tips: [
      'Keep your elbows pinned to your sides — they should not flare or travel forward.',
      'Fully extend the arms at the bottom and squeeze the triceps hard.',
      'Control the eccentric (return) phase — don\'t let the weight snap back up.',
    ],
  },
  {
    id: 'lateral-raises',
    name: 'Dumbbell Lateral Raises',
    sets: 3,
    reps: '12–15',
    restSeconds: 60,
    muscleGroup: 'Side Delts',
    equipment: 'Dumbbells',
    tips: [
      'Lead with your elbows, not your wrists — imagine pouring water from a jug.',
      'Stop at shoulder height; going higher recruits the traps instead of delts.',
      'Use a slight forward lean (10–15°) to better isolate the lateral head.',
    ],
  },
  {
    id: 'cable-flyes',
    name: 'Cable Chest Flyes',
    sets: 3,
    reps: '12–15',
    restSeconds: 60,
    muscleGroup: 'Chest',
    equipment: 'Cable Machine',
    tips: [
      'Maintain a slight bend in the elbows throughout — never fully straighten them.',
      'Think of hugging a large tree; the motion is an arc, not a press.',
      'Squeeze the pecs hard at the midline and hold for a beat before returning.',
    ],
  },
]

const PULL_EXERCISES: Exercise[] = [
  {
    id: 'barbell-row',
    name: 'Barbell Bent-Over Row',
    sets: 4,
    reps: '6–8',
    restSeconds: 120,
    muscleGroup: 'Back',
    equipment: 'Barbell',
    tips: [
      'Hinge at the hips until your torso is roughly 45°; keep a neutral spine.',
      'Pull the bar to your lower sternum/upper abdomen, not your chest.',
      'Drive your elbows back and squeeze the shoulder blades together at the top.',
    ],
  },
  {
    id: 'lat-pulldown',
    name: 'Lat Pulldown',
    sets: 4,
    reps: '8–10',
    restSeconds: 90,
    muscleGroup: 'Lats',
    equipment: 'Cable Machine, Wide Bar',
    tips: [
      'Lean back slightly (15–20°) and pull the bar to your upper chest.',
      'Initiate the pull by depressing your shoulder blades, not by bending your arms.',
      'Avoid swinging or using momentum — control the weight on the way up.',
    ],
  },
  {
    id: 'cable-row',
    name: 'Seated Cable Row',
    sets: 3,
    reps: '10–12',
    restSeconds: 90,
    muscleGroup: 'Mid Back',
    equipment: 'Cable Machine, V-Bar',
    tips: [
      'Sit tall with a slight forward lean at the start; don\'t round your lower back.',
      'Pull the handle to your navel and hold the contraction for 1 second.',
      'Return slowly — the stretch at full extension is where growth happens.',
    ],
  },
  {
    id: 'bicep-curl',
    name: 'Barbell Bicep Curl',
    sets: 3,
    reps: '10–12',
    restSeconds: 60,
    muscleGroup: 'Biceps',
    equipment: 'Barbell or EZ-Bar',
    tips: [
      'Keep your elbows stationary at your sides — don\'t let them drift forward.',
      'Supinate (rotate) your wrists at the top to fully contract the bicep.',
      'Lower the weight in 2–3 seconds for maximum time under tension.',
    ],
  },
  {
    id: 'face-pull',
    name: 'Cable Face Pull',
    sets: 3,
    reps: '15–20',
    restSeconds: 60,
    muscleGroup: 'Rear Delts / Rotator Cuff',
    equipment: 'Cable Machine, Rope',
    tips: [
      'Set the cable at upper-chest to eye level; pull the rope to your face.',
      'Externally rotate your shoulders at the end — your hands should finish beside your ears.',
      'Use light weight and focus on the squeeze; this is a health exercise, not an ego lift.',
    ],
  },
  {
    id: 'hammer-curl',
    name: 'Dumbbell Hammer Curl',
    sets: 3,
    reps: '10–12',
    restSeconds: 60,
    muscleGroup: 'Brachialis / Biceps',
    equipment: 'Dumbbells',
    tips: [
      'Keep a neutral (hammer) grip throughout — thumbs pointing up.',
      'Curl both arms simultaneously or alternate for better mind-muscle connection.',
      'Don\'t swing; if you need momentum, the weight is too heavy.',
    ],
  },
]

const LEGS_EXERCISES: Exercise[] = [
  {
    id: 'barbell-squat',
    name: 'Barbell Back Squat',
    sets: 4,
    reps: '5–6',
    restSeconds: 180,
    muscleGroup: 'Quads / Glutes',
    equipment: 'Barbell, Squat Rack',
    tips: [
      'Brace your core as if you\'re about to take a punch before unracking the bar.',
      'Break at the hips and knees simultaneously; keep your chest up and knees tracking over toes.',
      'Aim for at least parallel depth — hip crease below the top of the knee.',
    ],
  },
  {
    id: 'romanian-deadlift',
    name: 'Romanian Deadlift',
    sets: 4,
    reps: '8–10',
    restSeconds: 120,
    muscleGroup: 'Hamstrings / Glutes',
    equipment: 'Barbell or Dumbbells',
    tips: [
      'Push your hips back (not down) and maintain a neutral spine throughout.',
      'Lower the bar along your legs — it should almost graze your shins.',
      'Feel a deep stretch in the hamstrings at the bottom before driving the hips forward.',
    ],
  },
  {
    id: 'leg-press',
    name: 'Leg Press',
    sets: 3,
    reps: '10–12',
    restSeconds: 90,
    muscleGroup: 'Quads',
    equipment: 'Leg Press Machine',
    tips: [
      'Place feet shoulder-width apart at mid-platform; higher placement targets glutes more.',
      'Lower until your knees reach 90° — don\'t let your lower back peel off the pad.',
      'Never lock out your knees at the top; keep a slight bend to protect the joint.',
    ],
  },
  {
    id: 'leg-curl',
    name: 'Lying Leg Curl',
    sets: 3,
    reps: '10–12',
    restSeconds: 60,
    muscleGroup: 'Hamstrings',
    equipment: 'Leg Curl Machine',
    tips: [
      'Curl the weight until your heels nearly touch your glutes; don\'t stop short.',
      'Avoid lifting your hips off the pad — that\'s a sign the weight is too heavy.',
      'Pause at peak contraction for 1 second before lowering slowly.',
    ],
  },
  {
    id: 'calf-raises',
    name: 'Standing Calf Raises',
    sets: 4,
    reps: '15–20',
    restSeconds: 60,
    muscleGroup: 'Calves',
    equipment: 'Calf Raise Machine or Step',
    tips: [
      'Get a full stretch at the bottom — let your heels drop below the step.',
      'Rise all the way onto your toes and hold for 1–2 seconds at the top.',
      'Slow, controlled reps beat fast bouncing every time for calf development.',
    ],
  },
  {
    id: 'hip-thrust',
    name: 'Barbell Hip Thrust',
    sets: 4,
    reps: '10–12',
    restSeconds: 90,
    muscleGroup: 'Glutes',
    equipment: 'Barbell, Bench',
    tips: [
      'Position the bench just below your shoulder blades; feet flat, hip-width apart.',
      'Drive through your heels and squeeze your glutes hard at the top.',
      'Your shins should be vertical at the top — adjust foot placement if needed.',
    ],
  },
]

const CORE_EXERCISES: Exercise[] = [
  {
    id: 'plank',
    name: 'Plank',
    sets: 3,
    reps: '45–60 sec',
    restSeconds: 60,
    muscleGroup: 'Core',
    equipment: 'None',
    tips: [
      'Keep your body in a straight line from head to heels — no sagging hips.',
      'Squeeze your glutes and quads; the plank is a full-body tension exercise.',
      'Breathe steadily; holding your breath spikes blood pressure unnecessarily.',
    ],
  },
  {
    id: 'cable-crunch',
    name: 'Cable Crunch',
    sets: 3,
    reps: '12–15',
    restSeconds: 60,
    muscleGroup: 'Abs',
    equipment: 'Cable Machine, Rope',
    tips: [
      'Kneel and hold the rope at your temples; crunch by rounding your spine, not pulling with your arms.',
      'The movement should come from your abs contracting, not your hip flexors.',
      'Pause at the bottom of the crunch and feel the abs fully contracted.',
    ],
  },
  {
    id: 'hanging-leg-raise',
    name: 'Hanging Leg Raise',
    sets: 3,
    reps: '10–12',
    restSeconds: 60,
    muscleGroup: 'Lower Abs',
    equipment: 'Pull-Up Bar',
    tips: [
      'Avoid swinging — control the movement from a dead hang.',
      'Tuck your pelvis under (posterior tilt) as you raise your legs to engage the lower abs.',
      'Lower your legs slowly; the eccentric phase is just as important as the raise.',
    ],
  },
  {
    id: 'russian-twist',
    name: 'Russian Twist',
    sets: 3,
    reps: '20 total',
    restSeconds: 60,
    muscleGroup: 'Obliques',
    equipment: 'Weight Plate or Medicine Ball',
    tips: [
      'Lean back to about 45° and keep your feet off the floor for more challenge.',
      'Rotate from your torso, not just your arms — your shoulders should turn.',
      'Touch the weight to the floor on each side for full range of motion.',
    ],
  },
]

// ─── PPL Split ─────────────────────────────────────────────────────────────────

const PPL_SPLIT = [
  { day: 'Mon', focus: 'Push', emoji: '🔴', exercises: PUSH_EXERCISES },
  { day: 'Tue', focus: 'Pull', emoji: '🔵', exercises: PULL_EXERCISES },
  { day: 'Wed', focus: 'Legs', emoji: '🟢', exercises: LEGS_EXERCISES },
  { day: 'Thu', focus: 'Push', emoji: '🔴', exercises: PUSH_EXERCISES },
  { day: 'Fri', focus: 'Pull', emoji: '🔵', exercises: PULL_EXERCISES },
  { day: 'Sat', focus: 'Legs', emoji: '🟢', exercises: LEGS_EXERCISES },
  { day: 'Sun', focus: 'Rest', emoji: '😴', exercises: [] },
]

const LAZY_EXERCISES: Exercise[] = [
  PUSH_EXERCISES[0], // Bench Press
  PULL_EXERCISES[0], // Barbell Row
  LEGS_EXERCISES[0], // Squat
  PUSH_EXERCISES[2], // Shoulder Press
  CORE_EXERCISES[0], // Plank
]

const RECENT_SESSIONS = [
  { date: 'Yesterday', focus: 'Pull', duration: '52 min', volume: '4,820 kg' },
  { date: '2 days ago', focus: 'Push', duration: '48 min', volume: '5,100 kg' },
  { date: '3 days ago', focus: 'Legs', duration: '55 min', volume: '6,240 kg' },
]

// ─── Component ─────────────────────────────────────────────────────────────────

export default function GymDashboard() {
  const router = useRouter()
  const startSession = useWorkoutStore((s: any) => s.startSession)
  const todaysWorkout = useWorkoutStore((s: any) => s.todaysWorkout)
  const workoutHistory = useWorkoutStore((s: any) => s.workoutHistory)
  const setHistory = useWorkoutStore((s: any) => s.setHistory)

  const dayOfWeek = new Date().getDay()
  const pplIndex = dayOfWeek === 0 ? 6 : dayOfWeek - 1
  const todayPlan = PPL_SPLIT[pplIndex]

  const [expandedExercise, setExpandedExercise] = useState<string | null>(null)
  const [expandedWeekDay, setExpandedWeekDay] = useState<number | null>(null)

  // Fetch real workout history on mount
  useEffect(() => {
    workoutService.getHistory(1, 5).then((res: any) => {
      const logs = res?.logs ?? res?.data?.logs ?? res?.data ?? []
      if (Array.isArray(logs) && logs.length > 0) setHistory(logs)
    }).catch(() => {})
  }, [])

  // Use real today's workout exercises if available, else fall back to static PPL
  const realExercises = todaysWorkout?.exercises
  const displayExercises: Exercise[] = realExercises?.length
    ? realExercises.map((ex: any) => ({
        id: ex.id ?? ex._id ?? ex.exerciseId ?? String(Math.random()),
        name: ex.name ?? ex.exerciseName ?? 'Exercise',
        sets: ex.sets ?? 3,
        reps: String(ex.reps ?? '10'),
        restSeconds: ex.restTime ?? ex.restSeconds ?? 60,
        muscleGroup: (ex.muscleGroups ?? ex.muscleGroup ?? ['—']).join ? (ex.muscleGroups ?? [ex.muscleGroup]).join(', ') : ex.muscleGroup ?? '—',
        equipment: Array.isArray(ex.equipment) ? ex.equipment.join(', ') : ex.equipment ?? '—',
        tips: ex.formTips ?? ex.tips ?? [],
      }))
    : todayPlan.exercises

  const isRestDay = todaysWorkout?.isRestDay ?? todayPlan.focus === 'Rest'
  const focusLabel = todaysWorkout?.focus ?? todayPlan.focus
  const focusEmoji = todayPlan.emoji

  const focusColor =
    focusLabel === 'Push' ? colors.primary
    : focusLabel === 'Pull' ? '#2F80ED'
    : focusLabel === 'Legs' ? colors.primary
    : colors.textMuted

  const handleStartWorkout = () => {
    if (isRestDay) {
      Alert.alert('Rest Day', 'Today is your rest day. Recovery is part of the process! 💤')
      return
    }
    startSession({ exercises: displayExercises.map(e => ({ ...e, id: e.id })), mode: 'gym' })
    router.push('/workout/active')
  }

  const handleLazyMode = () => {
    startSession({ exercises: LAZY_EXERCISES.map(e => ({ ...e, id: e.id })), mode: 'gym' })
    router.push('/workout/active')
  }

  // Real recent sessions from store, fall back to static
  const recentSessions = workoutHistory?.length
    ? workoutHistory.slice(-5).reverse().map((log: any) => ({
        date: log?.date ? new Date(log.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '—',
        focus: log?.focus ?? log?.planType ?? 'Workout',
        duration: log?.durationMinutes ? `${log.durationMinutes} min` : '—',
        volume: log?.totalVolumeKg ? `${log.totalVolumeKg.toLocaleString('en-IN')} kg` : '—',
      }))
    : RECENT_SESSIONS

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.push('/(tabs)/workout')} style={styles.backBtn}>
          <Text style={styles.backArrow}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>🏋️ Gym Training</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Today's Workout Card */}
      <View style={[styles.todayCard, { borderColor: focusColor }]}>
        <View style={styles.todayCardTop}>
          <View>
            <Text style={styles.todayLabel}>TODAY'S FOCUS</Text>
            <Text style={[styles.todayFocus, { color: focusColor }]}>
              {focusEmoji} {focusLabel}
            </Text>
            {!isRestDay && (
              <Text style={styles.todayMeta}>
                {displayExercises.length} exercises · {displayExercises.reduce((a, e) => a + e.sets, 0)} total sets
              </Text>
            )}
          </View>
          {!isRestDay && (
            <View style={styles.todayBadge}>
              <Text style={styles.todayBadgeText}>{todaysWorkout ? 'AI PLAN' : 'PPL'}</Text>
            </View>
          )}
        </View>
        {isRestDay ? (
          <Text style={styles.restNote}>Active recovery: light walk, stretching, or mobility work.</Text>
        ) : (
          <View style={styles.buttonRow}>
            <Button title="▶  Start Workout" onPress={handleStartWorkout} fullWidth style={{ flex: 1, marginRight: 8 }} />
            <Button title="⚡ Lazy Mode" onPress={handleLazyMode} variant="secondary" style={{ flex: 1 }} />
          </View>
        )}
      </View>

      {/* Lazy Mode Info */}
      {!isRestDay && (
        <View style={styles.lazyInfo}>
          <Text style={styles.lazyInfoText}>⚡ Lazy Mode — 5 compound lifts, ~30 min, full body stimulus</Text>
        </View>
      )}

      {/* Today's Exercise List */}
      {!isRestDay && (
        <>
          <Text style={styles.sectionTitle}>Today's Exercises</Text>
          {displayExercises.map((ex) => {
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
                    <Text style={styles.exerciseMeta}>
                      {ex.muscleGroup} · {ex.equipment}
                    </Text>
                  </View>
                  <View style={styles.exerciseRight}>
                    <Text style={styles.exerciseSets}>
                      {ex.sets} × {ex.reps}
                    </Text>
                    <Text style={styles.exerciseRest}>
                      {ex.restSeconds >= 60
                        ? `${ex.restSeconds / 60}m rest`
                        : `${ex.restSeconds}s rest`}
                    </Text>
                    <Text style={styles.expandIcon}>{isExpanded ? '▲' : '▼'}</Text>
                  </View>
                </TouchableOpacity>
                {isExpanded && (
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
          })}
        </>
      )}

      {/* Weekly PPL Split */}
      <Text style={styles.sectionTitle}>Weekly PPL Split</Text>
      <View style={styles.weekRow}>
        {PPL_SPLIT.map((d, i) => {
          const isToday = i === pplIndex
          const dayColor =
            d.focus === 'Push'
              ? colors.primary
              : d.focus === 'Pull'
              ? '#2F80ED'
              : d.focus === 'Legs'
              ? colors.primary
              : colors.textMuted
          return (
            <TouchableOpacity
              key={d.day}
              onPress={() => setExpandedWeekDay(expandedWeekDay === i ? null : i)}
              style={[
                styles.weekDayPill,
                isToday && { borderColor: dayColor, borderWidth: 2 },
                { backgroundColor: isToday ? dayColor + '22' : colors.surface },
              ]}
            >
              <Text style={[styles.weekDayLabel, isToday && { color: dayColor }]}>{d.day}</Text>
              <Text style={[styles.weekDayFocus, { color: dayColor }]}>{d.focus.slice(0, 4)}</Text>
            </TouchableOpacity>
          )
        })}
      </View>

      {/* Expanded day exercises */}
      {expandedWeekDay !== null && PPL_SPLIT[expandedWeekDay].exercises.length > 0 && (
        <View style={styles.expandedDay}>
          <Text style={styles.expandedDayTitle}>
            {PPL_SPLIT[expandedWeekDay].day} — {PPL_SPLIT[expandedWeekDay].focus}
          </Text>
          {PPL_SPLIT[expandedWeekDay].exercises.map((ex) => (
            <View key={ex.id} style={styles.expandedExRow}>
              <Text style={styles.expandedExName}>{ex.name}</Text>
              <Text style={styles.expandedExMeta}>
                {ex.sets} × {ex.reps}
              </Text>
            </View>
          ))}
        </View>
      )}

      {/* Recent Sessions — real data from API, falls back to static */}
      <Text style={styles.sectionTitle}>Recent Sessions</Text>
      {recentSessions.map((s: any, i: number) => (
        <View key={i} style={styles.sessionRow}>
          <View>
            <Text style={styles.sessionDate}>{s.date}</Text>
            <Text style={styles.sessionFocus}>{s.focus}</Text>
          </View>
          <View style={styles.sessionStats}>
            <Text style={styles.sessionStat}>⏱ {s.duration}</Text>
            {s.volume !== '—' && (
              <Text style={[styles.sessionStat, { color: colors.primary }]}>🏋️ {s.volume}</Text>
            )}
          </View>
        </View>
      ))}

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
  },
  todayCardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 },
  todayLabel: { fontSize: 11, letterSpacing: 1.5, color: colors.textMuted, marginBottom: 4 },
  todayFocus: { fontSize: 28, fontWeight: '800' },
  todayMeta: { color: colors.textSecondary, marginTop: 4, fontSize: 13 },
  todayBadge: {
    backgroundColor: colors.surfaceHighlight,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  todayBadgeText: { color: colors.textSecondary, fontSize: 12, fontWeight: '700' },
  restNote: { color: colors.textSecondary, fontSize: 14, lineHeight: 20 },
  buttonRow: { flexDirection: 'row' },

  lazyInfo: {
    marginHorizontal: 16,
    marginBottom: 8,
    backgroundColor: colors.primary + '18',
    borderRadius: 10,
    padding: 10,
  },
  lazyInfoText: { color: colors.primary, fontSize: 12 },

  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
    marginHorizontal: 16,
    marginTop: 20,
    marginBottom: 10,
  },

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
  expandIcon: { fontSize: 10, color: colors.textMuted, marginTop: 4 },

  tipsContainer: {
    backgroundColor: colors.surfaceHighlight,
    padding: 14,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  tipsTitle: { fontSize: 12, fontWeight: '700', color: colors.textSecondary, letterSpacing: 1, marginBottom: 8 },
  tipRow: { flexDirection: 'row', marginBottom: 6 },
  tipBullet: { color: colors.primary, fontWeight: '700', marginRight: 6, width: 16 },
  tipText: { flex: 1, color: colors.textSecondary, fontSize: 13, lineHeight: 18 },

  weekRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginHorizontal: 16,
    marginBottom: 8,
  },
  weekDayPill: {
    flex: 1,
    marginHorizontal: 2,
    borderRadius: 10,
    paddingVertical: 8,
    alignItems: 'center',
  },
  weekDayLabel: { fontSize: 11, fontWeight: '700', color: colors.textPrimary },
  weekDayFocus: { fontSize: 9, marginTop: 2 },

  expandedDay: {
    marginHorizontal: 16,
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
  },
  expandedDayTitle: { fontSize: 14, fontWeight: '700', color: colors.textPrimary, marginBottom: 10 },
  expandedExRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  expandedExName: { color: colors.textSecondary, fontSize: 13 },
  expandedExMeta: { color: colors.primary, fontSize: 13, fontWeight: '600' },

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
  sessionStats: { alignItems: 'flex-end' },
  sessionStat: { color: colors.textSecondary, fontSize: 13 },
})
