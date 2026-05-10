import React, { useEffect, useState } from 'react'
import { View, Text, ScrollView, StyleSheet, TouchableOpacity } from 'react-native'
import { useRouter } from 'expo-router'
import colors from '../../src/theme/colors'
import Button from '../../src/components/ui/Button'
import { useWorkoutStore } from '../../src/store'
import workoutService from '../../src/services/workoutService'

// ─── Types ────────────────────────────────────────────────────────────────────

interface ZumbaMove {
  id: string
  name: string
  origin: string
  duration: string
  intensity: 'Low' | 'Medium' | 'High'
  caloriesBurn: string
  musclesFocused: string[]
  steps: string[]
  musicTempo: string
  tip: string
}

// ─── Move Data ─────────────────────────────────────────────────────────────────

const LATIN_MOVES: ZumbaMove[] = [
  {
    id: 'salsa-basic',
    name: 'Salsa Basic Step',
    origin: 'Cuban / Puerto Rican',
    duration: '3 min',
    intensity: 'Medium',
    caloriesBurn: '25–35 cal',
    musclesFocused: ['Hips', 'Core', 'Legs'],
    steps: [
      'Step left foot to the left on beat 1.',
      'Bring right foot to meet left on beat 2.',
      'Step left foot back to center on beat 3. Pause on beat 4.',
      'Mirror: step right foot to the right on beat 5, and repeat.',
      'Add hip sway — let your hips follow each step naturally.',
    ],
    musicTempo: '160–180 BPM',
    tip: 'Keep your upper body relaxed and let the movement come from your hips, not your shoulders.',
  },
  {
    id: 'merengue-march',
    name: 'Merengue March',
    origin: 'Dominican Republic',
    duration: '3 min',
    intensity: 'Low',
    caloriesBurn: '15–20 cal',
    musclesFocused: ['Hips', 'Calves', 'Core'],
    steps: [
      'March in place, lifting your knees to hip height.',
      'Shift your weight fully onto each foot as you step.',
      'Add a hip drop on each step — let the hip on the standing leg drop down.',
      'Swing your arms naturally in opposition to your legs.',
      'Progress to moving forward, backward, and side to side.',
    ],
    musicTempo: '120–160 BPM',
    tip: 'Merengue is the easiest Latin dance to learn. Focus on the hip drop — it\'s the signature move.',
  },
  {
    id: 'cumbia-step',
    name: 'Cumbia Step',
    origin: 'Colombia',
    duration: '3 min',
    intensity: 'Medium',
    caloriesBurn: '20–30 cal',
    musclesFocused: ['Glutes', 'Hips', 'Legs'],
    steps: [
      'Step back with your right foot on beat 1.',
      'Bring your right foot back to center on beat 2.',
      'Step to the right on beat 3, then close on beat 4.',
      'The pattern creates a small backward-and-side movement.',
      'Add a slight hip circle as you step back.',
    ],
    musicTempo: '90–110 BPM',
    tip: 'Cumbia has a slower, more grounded feel than salsa. Let your hips circle smoothly.',
  },
  {
    id: 'reggaeton-bounce',
    name: 'Reggaeton Bounce',
    origin: 'Puerto Rico',
    duration: '3 min',
    intensity: 'High',
    caloriesBurn: '35–45 cal',
    musclesFocused: ['Glutes', 'Core', 'Legs'],
    steps: [
      'Stand with feet shoulder-width apart, slight bend in the knees.',
      'Bounce rhythmically by bending and straightening your knees.',
      'Add a forward hip thrust on the downbeat.',
      'Swing your arms forward and back in opposition.',
      'Progress to moving around the room while maintaining the bounce.',
    ],
    musicTempo: '80–100 BPM',
    tip: 'The power comes from your glutes. Squeeze them on each hip thrust for maximum burn.',
  },
]

const BOLLYWOOD_MOVES: ZumbaMove[] = [
  {
    id: 'bhangra-arms',
    name: 'Bhangra Arm Circles',
    origin: 'Punjab, India',
    duration: '3 min',
    intensity: 'Medium',
    caloriesBurn: '20–28 cal',
    musclesFocused: ['Shoulders', 'Arms', 'Core'],
    steps: [
      'Stand with feet shoulder-width apart, slight bend in knees.',
      'Raise both arms to shoulder height, elbows bent at 90°.',
      'Circle your forearms forward in small, rhythmic circles.',
      'Add a side-to-side weight shift with each circle.',
      'Progress to larger arm movements and add a knee lift.',
    ],
    musicTempo: '140–160 BPM',
    tip: 'Bhangra is all about energy and joy. Smile and let the music move you!',
  },
  {
    id: 'bollywood-step-touch',
    name: 'Bollywood Step Touch',
    origin: 'India',
    duration: '3 min',
    intensity: 'Low',
    caloriesBurn: '15–22 cal',
    musclesFocused: ['Legs', 'Hips', 'Arms'],
    steps: [
      'Step to the right, touching your left foot beside your right.',
      'Step to the left, touching your right foot beside your left.',
      'Add expressive arm movements — reach up, out, or across your body.',
      'Incorporate head movements: tilt side to side with the music.',
      'Add a clap or snap on the touch for rhythm.',
    ],
    musicTempo: '120–140 BPM',
    tip: 'Bollywood dance is expressive. Use your face and hands to tell a story.',
  },
  {
    id: 'garba-spin',
    name: 'Garba Spin',
    origin: 'Gujarat, India',
    duration: '3 min',
    intensity: 'High',
    caloriesBurn: '30–40 cal',
    musclesFocused: ['Full Body', 'Core', 'Legs'],
    steps: [
      'Stand with feet together. Clap twice on beats 1 and 2.',
      'Step to the right on beat 3, crossing your left foot behind.',
      'Spin 360° to the right on beats 4–6.',
      'Repeat to the left side.',
      'Add arm movements: raise arms overhead during the spin.',
    ],
    musicTempo: '160–180 BPM',
    tip: 'Spot a fixed point on the wall to prevent dizziness during spins.',
  },
  {
    id: 'hip-hop-india',
    name: 'Desi Hip Hop',
    origin: 'India (fusion)',
    duration: '3 min',
    intensity: 'High',
    caloriesBurn: '35–45 cal',
    musclesFocused: ['Full Body', 'Core', 'Glutes'],
    steps: [
      'Start with a basic bounce: bend knees rhythmically to the beat.',
      'Add a chest pop on the downbeat — isolate your chest forward.',
      'Step side to side with a shoulder roll on each step.',
      'Add a body roll: start from your head, wave down through your chest and hips.',
      'Combine all elements into a flowing sequence.',
    ],
    musicTempo: '90–110 BPM',
    tip: 'Isolations are key in hip hop. Practice moving one body part at a time before combining.',
  },
]

const CARDIO_DANCE: ZumbaMove[] = [
  {
    id: 'grapevine',
    name: 'Grapevine',
    origin: 'Aerobics Classic',
    duration: '2 min',
    intensity: 'Medium',
    caloriesBurn: '18–25 cal',
    musclesFocused: ['Legs', 'Hips', 'Calves'],
    steps: [
      'Step right foot to the right.',
      'Cross left foot behind the right.',
      'Step right foot to the right again.',
      'Tap left foot beside right (or kick/jump for more intensity).',
      'Reverse: step left, cross right behind, step left, tap right.',
    ],
    musicTempo: '130–150 BPM',
    tip: 'Keep your steps light and quick. The grapevine is a great warm-up move.',
  },
  {
    id: 'cha-cha',
    name: 'Cha-Cha Step',
    origin: 'Cuba',
    duration: '3 min',
    intensity: 'Medium',
    caloriesBurn: '22–30 cal',
    musclesFocused: ['Hips', 'Legs', 'Core'],
    steps: [
      'Step forward with your left foot on beat 1.',
      'Transfer weight to right foot on beat 2.',
      'Cha-cha-cha: left-right-left in quick succession on beats 3-and-4.',
      'Step back with right foot on beat 5.',
      'Transfer weight to left, then cha-cha-cha right-left-right.',
    ],
    musicTempo: '120–130 BPM',
    tip: 'The "cha-cha-cha" is three quick steps. Keep them small and controlled.',
  },
  {
    id: 'mambo',
    name: 'Mambo Step',
    origin: 'Cuba / Haiti',
    duration: '3 min',
    intensity: 'High',
    caloriesBurn: '28–38 cal',
    musclesFocused: ['Full Body', 'Hips', 'Core'],
    steps: [
      'Step forward with your left foot, transferring weight forward.',
      'Rock back onto your right foot.',
      'Step left foot back to center.',
      'Pause (or tap) on beat 4.',
      'Repeat on the right side. Add big arm swings for intensity.',
    ],
    musicTempo: '180–220 BPM',
    tip: 'Mambo is fast! Start slow to get the footwork right, then build up speed.',
  },
  {
    id: 'zumba-cool-down',
    name: 'Cool-Down Sway',
    origin: 'Zumba Original',
    duration: '3 min',
    intensity: 'Low',
    caloriesBurn: '8–12 cal',
    musclesFocused: ['Full Body', 'Breathing'],
    steps: [
      'Stand with feet shoulder-width apart.',
      'Sway side to side slowly, shifting weight from foot to foot.',
      'Raise your arms overhead on the sway and lower them on the return.',
      'Add a gentle torso twist with each sway.',
      'Gradually slow your movement and deepen your breathing.',
    ],
    musicTempo: '60–80 BPM',
    tip: 'Use this to bring your heart rate down gradually. Never stop abruptly after intense cardio.',
  },
]

// ─── Class Formats ─────────────────────────────────────────────────────────────

const CLASSES = [
  {
    id: 'latin',
    title: 'Latin Fiesta',
    emoji: '💃',
    duration: '45 min',
    intensity: 'Medium–High',
    calories: '300–450 cal',
    description: 'Classic Zumba with salsa, merengue, cumbia, and reggaeton.',
    moves: LATIN_MOVES,
    color: '#e74c3c',
  },
  {
    id: 'bollywood',
    title: 'Bollywood Beats',
    emoji: '🎵',
    duration: '40 min',
    intensity: 'Medium–High',
    calories: '280–400 cal',
    description: 'High-energy Indian dance fusion with bhangra, garba, and Bollywood moves.',
    moves: BOLLYWOOD_MOVES,
    color: '#f39c12',
  },
  {
    id: 'cardio',
    title: 'Cardio Dance Mix',
    emoji: '🔥',
    duration: '35 min',
    intensity: 'High',
    calories: '350–500 cal',
    description: 'Maximum calorie burn with grapevine, cha-cha, mambo, and cool-down.',
    moves: CARDIO_DANCE,
    color: colors.primary,
  },
]

const INTENSITY_COLORS = {
  Low: colors.primary,
  Medium: colors.primary,
  High: colors.error,
}

// ─── Component ─────────────────────────────────────────────────────────────────

export default function ZumbaDashboard() {
  const router = useRouter()
  const startSession = useWorkoutStore((s: any) => s.startSession)
  const todaysWorkout = useWorkoutStore((s: any) => s.todaysWorkout)
  const workoutHistory = useWorkoutStore((s: any) => s.workoutHistory)
  const setHistory = useWorkoutStore((s: any) => s.setHistory)

  const [selectedClass, setSelectedClass] = useState<string>('latin')
  const [expandedMove, setExpandedMove] = useState<string | null>(null)

  // Fetch real workout history on mount
  useEffect(() => {
    workoutService.getHistory(1, 5).then((res: any) => {
      const logs = res?.logs ?? res?.data?.logs ?? res?.data ?? []
      if (Array.isArray(logs) && logs.length > 0) setHistory(logs)
    }).catch(() => {})
  }, [])

  const activeClass = CLASSES.find((c) => c.id === selectedClass)!

  // If real today's workout exists for zumba mode, use its exercises; else use static moves
  const realExercises = todaysWorkout?.exercises
  const useRealData = !!(realExercises?.length)

  const handleStartClass = () => {
    const exercises = useRealData
      ? realExercises.map((ex: any) => ({
          id: ex.id ?? ex._id ?? ex.exerciseId ?? String(Math.random()),
          name: ex.name ?? ex.moveName ?? 'Move',
          sets: 1,
          reps: ex.duration ?? ex.reps ?? '3 min',
          restSeconds: ex.restTime ?? 15,
          muscleGroup: Array.isArray(ex.muscleGroups) ? ex.muscleGroups.join(', ') : ex.muscleGroup ?? 'Full Body',
        }))
      : activeClass.moves.map((m) => ({
          id: m.id,
          name: m.name,
          sets: 1,
          reps: m.duration,
          restSeconds: 15,
          muscleGroup: m.musclesFocused.join(', '),
        }))
    startSession({ exercises, mode: 'zumba' })
    router.push('/workout/active')
  }

  // Real recent sessions
  const recentSessions = workoutHistory?.length
    ? workoutHistory.slice(-3).reverse().map((log: any) => ({
        date: log?.date ? new Date(log.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '—',
        focus: log?.focus ?? 'Zumba Session',
        duration: log?.durationMinutes ? `${log.durationMinutes} min` : '—',
        calories: log?.totalCaloriesBurned ? `${log.totalCaloriesBurned} cal` : '—',
      }))
    : []

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.push('/(tabs)/workout')} style={styles.backBtn}>
          <Text style={styles.backArrow}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>💃 Zumba / Dance</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Class Selector */}
      <View style={styles.classSelector}>
        {CLASSES.map((c) => (
          <TouchableOpacity
            key={c.id}
            onPress={() => { setSelectedClass(c.id); setExpandedMove(null) }}
            style={[
              styles.classChip,
              selectedClass === c.id && { backgroundColor: c.color },
            ]}
          >
            <Text style={styles.classEmoji}>{c.emoji}</Text>
            <Text style={[styles.classChipLabel, selectedClass === c.id && { color: '#fff' }]}>
              {c.title}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Active Class Card */}
      <View style={[styles.classCard, { borderColor: activeClass.color }]}>
        <Text style={styles.classTitle}>{activeClass.emoji} {activeClass.title}</Text>
        {useRealData && todaysWorkout?.focus && (
          <Text style={{ color: activeClass.color, fontSize: 12, fontWeight: '700', marginBottom: 4 }}>
            🤖 AI: {todaysWorkout.focus}
          </Text>
        )}
        <Text style={styles.classDesc}>{activeClass.description}</Text>
        <View style={styles.classMeta}>
          <Text style={styles.classMetaText}>⏱ {activeClass.duration}</Text>
          <Text style={[styles.classMetaText, { marginLeft: 12 }]}>🔥 {activeClass.calories}</Text>
          <Text style={[styles.classMetaText, { marginLeft: 12 }]}>💪 {activeClass.intensity}</Text>
        </View>
        <Button
          title={`▶  Start ${activeClass.title}`}
          onPress={handleStartClass}
          fullWidth
          style={{ marginTop: 12 }}
        />
      </View>

      {/* Zumba Benefits */}
      <View style={styles.benefitsBanner}>
        <Text style={styles.benefitsTitle}>🎵 Why Zumba?</Text>
        <Text style={styles.benefitsText}>
          Zumba burns 300–600 calories per session, improves cardiovascular health, boosts mood through music, and is so fun you forget you're exercising.
        </Text>
      </View>

      {/* Move List */}
      <Text style={styles.sectionTitle}>Moves in This Class</Text>
      {activeClass.moves.map((move) => {
        const isExpanded = expandedMove === move.id
        return (
          <View key={move.id} style={styles.moveCard}>
            <TouchableOpacity
              onPress={() => setExpandedMove(isExpanded ? null : move.id)}
              style={styles.moveRow}
              activeOpacity={0.7}
            >
              <View style={styles.moveLeft}>
                <Text style={styles.moveName}>{move.name}</Text>
                <Text style={styles.moveOrigin}>🌍 {move.origin}</Text>
                <Text style={styles.moveMuscles}>{move.musclesFocused.join(' · ')}</Text>
              </View>
              <View style={styles.moveRight}>
                <Text style={styles.moveDuration}>{move.duration}</Text>
                <Text style={styles.moveCal}>{move.caloriesBurn}</Text>
                <View style={[styles.intensityDot, { backgroundColor: INTENSITY_COLORS[move.intensity] }]} />
                <Text style={styles.expandIcon}>{isExpanded ? '▲' : '▼'}</Text>
              </View>
            </TouchableOpacity>

            {isExpanded && (
              <View style={styles.moveDetails}>
                {/* Steps */}
                <Text style={styles.detailTitle}>How to Do It</Text>
                {move.steps.map((step, i) => (
                  <View key={i} style={styles.stepRow}>
                    <Text style={styles.stepNum}>{i + 1}.</Text>
                    <Text style={styles.stepText}>{step}</Text>
                  </View>
                ))}

                {/* Music */}
                <View style={styles.musicBox}>
                  <Text style={styles.musicTitle}>🎵 Music Tempo</Text>
                  <Text style={styles.musicText}>{move.musicTempo}</Text>
                </View>

                {/* Tip */}
                <View style={styles.tipBox}>
                  <Text style={styles.tipTitle}>💡 Pro Tip</Text>
                  <Text style={styles.tipText}>{move.tip}</Text>
                </View>
              </View>
            )}
          </View>
        )
      })}

      {/* Recent Sessions — real data */}
      {recentSessions.length > 0 && (
        <>
          <Text style={styles.sectionTitle}>Recent Sessions</Text>
          {recentSessions.map((s: any, i: number) => (
            <View key={i} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.border }}>
              <View>
                <Text style={{ color: colors.textPrimary, fontWeight: '600' }}>{s.date}</Text>
                <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 2 }}>{s.focus}</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={{ color: colors.textSecondary }}>⏱ {s.duration}</Text>
                {s.calories !== '—' && <Text style={{ color: colors.primary, fontSize: 12 }}>🔥 {s.calories}</Text>}
              </View>
            </View>
          ))}
        </>
      )}

      {/* Calorie Comparison */}
      <View style={styles.calorieCard}>
        <Text style={styles.sectionTitle}>Calorie Burn Comparison</Text>
        {[
          { activity: 'Zumba (45 min)', cal: '400–500', bar: 0.9 },
          { activity: 'Running (45 min)', cal: '350–450', bar: 0.8 },
          { activity: 'Cycling (45 min)', cal: '300–400', bar: 0.7 },
          { activity: 'Walking (45 min)', cal: '150–200', bar: 0.35 },
        ].map((item, i) => (
          <View key={i} style={styles.calRow}>
            <Text style={styles.calActivity}>{item.activity}</Text>
            <View style={styles.calBarBg}>
              <View style={[styles.calBar, { width: `${item.bar * 100}%` as any, backgroundColor: activeClass.color }]} />
            </View>
            <Text style={styles.calNum}>{item.cal}</Text>
          </View>
        ))}
      </View>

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

  classSelector: { flexDirection: 'row', padding: 12, gap: 8 },
  classChip: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 10,
    alignItems: 'center',
  },
  classEmoji: { fontSize: 20, marginBottom: 4 },
  classChipLabel: { fontSize: 10, fontWeight: '600', color: colors.textSecondary, textAlign: 'center' },

  classCard: {
    margin: 16,
    marginTop: 4,
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
  },
  classTitle: { fontSize: 20, fontWeight: '800', color: colors.textPrimary },
  classDesc: { color: colors.textSecondary, marginTop: 6, lineHeight: 20 },
  classMeta: { flexDirection: 'row', marginTop: 10 },
  classMetaText: { color: colors.textMuted, fontSize: 13 },

  benefitsBanner: {
    marginHorizontal: 16,
    backgroundColor: '#e74c3c18',
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
  },
  benefitsTitle: { color: '#e74c3c', fontWeight: '700', marginBottom: 6 },
  benefitsText: { color: colors.textSecondary, fontSize: 13, lineHeight: 18 },

  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 10,
  },

  moveCard: {
    marginHorizontal: 16,
    marginBottom: 8,
    backgroundColor: colors.surface,
    borderRadius: 12,
    overflow: 'hidden',
  },
  moveRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 14,
  },
  moveLeft: { flex: 1, marginRight: 12 },
  moveName: { fontSize: 15, fontWeight: '600', color: colors.textPrimary },
  moveOrigin: { fontSize: 11, color: colors.textMuted, marginTop: 2 },
  moveMuscles: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  moveRight: { alignItems: 'flex-end' },
  moveDuration: { fontSize: 13, fontWeight: '700', color: '#e74c3c' },
  moveCal: { fontSize: 11, color: colors.primary, marginTop: 2 },
  intensityDot: { width: 6, height: 6, borderRadius: 3, marginTop: 4 },
  expandIcon: { fontSize: 10, color: colors.textMuted, marginTop: 4 },

  moveDetails: {
    backgroundColor: colors.surfaceHighlight,
    padding: 14,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  detailTitle: { fontSize: 12, fontWeight: '700', color: colors.textSecondary, letterSpacing: 1, marginBottom: 8 },
  stepRow: { flexDirection: 'row', marginBottom: 6 },
  stepNum: { color: '#e74c3c', fontWeight: '700', marginRight: 6, width: 18 },
  stepText: { flex: 1, color: colors.textSecondary, fontSize: 13, lineHeight: 18 },
  musicBox: {
    marginTop: 12,
    backgroundColor: '#e74c3c18',
    borderRadius: 8,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  musicTitle: { color: '#e74c3c', fontWeight: '700', fontSize: 12, marginRight: 8 },
  musicText: { color: colors.textSecondary, fontSize: 13 },
  tipBox: {
    marginTop: 8,
    backgroundColor: colors.primary + '18',
    borderRadius: 8,
    padding: 10,
  },
  tipTitle: { color: colors.primary, fontWeight: '700', fontSize: 12, marginBottom: 4 },
  tipText: { color: colors.textSecondary, fontSize: 13, lineHeight: 18 },

  calorieCard: {
    marginHorizontal: 16,
    marginTop: 8,
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
  },
  calRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  calActivity: { color: colors.textSecondary, fontSize: 12, width: 110 },
  calBarBg: { flex: 1, height: 8, backgroundColor: colors.surfaceHighlight, borderRadius: 4, marginHorizontal: 8 },
  calBar: { height: 8, borderRadius: 4 },
  calNum: { color: colors.textPrimary, fontSize: 12, fontWeight: '600', width: 70, textAlign: 'right' },
})
