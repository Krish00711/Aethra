import React, { useEffect, useState } from 'react'
import { View, Text, ScrollView, StyleSheet, TouchableOpacity } from 'react-native'
import { useRouter } from 'expo-router'
import colors from '../../src/theme/colors'
import Button from '../../src/components/ui/Button'
import { useWorkoutStore } from '../../src/store'
import workoutService from '../../src/services/workoutService'

// ─── Types ────────────────────────────────────────────────────────────────────

interface YogaPose {
  id: string
  name: string
  sanskritName: string
  duration: string
  category: string
  level: 'Beginner' | 'Intermediate' | 'Advanced'
  benefits: string[]
  instructions: string[]
  breathwork: string
}

// ─── Pose Data ─────────────────────────────────────────────────────────────────

const MORNING_FLOW: YogaPose[] = [
  {
    id: 'mountain-pose',
    name: 'Mountain Pose',
    sanskritName: 'Tadasana',
    duration: '60 sec',
    category: 'Standing',
    level: 'Beginner',
    benefits: ['Improves posture', 'Strengthens thighs and ankles', 'Grounds and centres the mind'],
    instructions: [
      'Stand with feet together or hip-width apart, arms at your sides.',
      'Distribute weight evenly across all four corners of each foot.',
      'Engage your thighs, lift your kneecaps, and lengthen your spine.',
      'Roll your shoulders back and down; palms face forward.',
    ],
    breathwork: 'Breathe deeply and evenly. Feel your breath expand your ribcage in all directions.',
  },
  {
    id: 'sun-salutation-a',
    name: 'Sun Salutation A',
    sanskritName: 'Surya Namaskar A',
    duration: '5 rounds',
    category: 'Flow',
    level: 'Beginner',
    benefits: ['Warms the entire body', 'Improves flexibility and strength', 'Energises the nervous system'],
    instructions: [
      'Start in Mountain Pose. Inhale, sweep arms overhead (Urdhva Hastasana).',
      'Exhale, fold forward (Uttanasana). Inhale, half-lift (Ardha Uttanasana).',
      'Exhale, step or jump back to Plank. Lower to Chaturanga.',
      'Inhale, Upward Dog. Exhale, Downward Dog. Hold 5 breaths.',
      'Inhale, step or jump forward. Exhale, fold. Inhale, rise. Exhale, Mountain.',
    ],
    breathwork: 'Each movement is linked to an inhale or exhale. Never hold your breath.',
  },
  {
    id: 'warrior-1',
    name: 'Warrior I',
    sanskritName: 'Virabhadrasana I',
    duration: '45 sec each side',
    category: 'Standing',
    level: 'Beginner',
    benefits: ['Strengthens legs and core', 'Opens hips and chest', 'Builds focus and determination'],
    instructions: [
      'From Mountain, step your left foot back 3–4 feet. Turn it out 45°.',
      'Bend your right knee to 90°; keep it directly over your ankle.',
      'Square your hips toward the front as much as possible.',
      'Raise your arms overhead, palms facing each other or touching.',
    ],
    breathwork: 'Inhale to lengthen the spine; exhale to sink deeper into the lunge.',
  },
  {
    id: 'warrior-2',
    name: 'Warrior II',
    sanskritName: 'Virabhadrasana II',
    duration: '45 sec each side',
    category: 'Standing',
    level: 'Beginner',
    benefits: ['Strengthens legs and arms', 'Opens hips and groin', 'Improves stamina'],
    instructions: [
      'From Warrior I, open your hips and arms to the side.',
      'Front knee stays over the ankle; back leg is straight.',
      'Arms extend parallel to the floor; gaze over your front fingertips.',
      'Keep your torso directly over your pelvis — don\'t lean forward.',
    ],
    breathwork: 'Breathe steadily. With each exhale, sink a little deeper.',
  },
  {
    id: 'downward-dog',
    name: 'Downward Facing Dog',
    sanskritName: 'Adho Mukha Svanasana',
    duration: '60 sec',
    category: 'Inversion',
    level: 'Beginner',
    benefits: ['Stretches hamstrings and calves', 'Strengthens arms and shoulders', 'Calms the nervous system'],
    instructions: [
      'Start on hands and knees. Tuck toes and lift hips toward the ceiling.',
      'Straighten your legs as much as possible; press your heels toward the floor.',
      'Spread your fingers wide and press through your palms to take weight off your wrists.',
      'Let your head hang between your arms; ears align with your upper arms.',
    ],
    breathwork: 'Inhale to lengthen the spine; exhale to press the heels down.',
  },
  {
    id: 'child-pose',
    name: "Child's Pose",
    sanskritName: 'Balasana',
    duration: '90 sec',
    category: 'Restorative',
    level: 'Beginner',
    benefits: ['Releases lower back tension', 'Calms the mind', 'Gently stretches hips and thighs'],
    instructions: [
      'Kneel and sit back on your heels. Separate your knees hip-width or wider.',
      'Fold forward, extending your arms in front of you or resting them alongside your body.',
      'Rest your forehead on the mat and let your whole body relax.',
      'Breathe into your lower back — feel it expand with each inhale.',
    ],
    breathwork: 'Long, slow breaths. Let each exhale release tension from your back.',
  },
]

const STRENGTH_FLOW: YogaPose[] = [
  {
    id: 'chair-pose',
    name: 'Chair Pose',
    sanskritName: 'Utkatasana',
    duration: '45 sec',
    category: 'Standing',
    level: 'Intermediate',
    benefits: ['Strengthens quads and glutes', 'Tones the core', 'Builds heat and endurance'],
    instructions: [
      'Stand with feet together. Inhale, raise arms overhead.',
      'Exhale, bend your knees as if sitting in a chair.',
      'Keep your weight in your heels; your knees should not go past your toes.',
      'Lengthen your tailbone down and lift your chest.',
    ],
    breathwork: 'Breathe steadily. Resist the urge to hold your breath when it gets hard.',
  },
  {
    id: 'plank-yoga',
    name: 'Plank Pose',
    sanskritName: 'Phalakasana',
    duration: '60 sec',
    category: 'Core',
    level: 'Intermediate',
    benefits: ['Builds core and arm strength', 'Improves posture', 'Prepares for arm balances'],
    instructions: [
      'From Downward Dog, shift forward until shoulders are over wrists.',
      'Body forms a straight line from head to heels.',
      'Engage your core, glutes, and quads simultaneously.',
      'Press the floor away with your palms; don\'t let your hips sag.',
    ],
    breathwork: 'Breathe slowly and deeply. Each breath should be controlled, not gasping.',
  },
  {
    id: 'boat-pose',
    name: 'Boat Pose',
    sanskritName: 'Navasana',
    duration: '30 sec × 3',
    category: 'Core',
    level: 'Intermediate',
    benefits: ['Strengthens deep core and hip flexors', 'Improves balance', 'Stimulates digestion'],
    instructions: [
      'Sit with knees bent. Lean back slightly and lift your feet off the floor.',
      'Straighten your legs to a 45° angle if possible; keep your spine long.',
      'Extend your arms parallel to the floor, palms facing each other.',
      'Balance on your sitting bones — not your tailbone.',
    ],
    breathwork: 'Exhale to engage the core; inhale to lengthen the spine.',
  },
  {
    id: 'warrior-3',
    name: 'Warrior III',
    sanskritName: 'Virabhadrasana III',
    duration: '30 sec each side',
    category: 'Balance',
    level: 'Intermediate',
    benefits: ['Strengthens the entire posterior chain', 'Improves balance and focus', 'Tones the core'],
    instructions: [
      'From Warrior I, shift weight onto your front foot.',
      'Hinge forward at the hip, lifting your back leg until it\'s parallel to the floor.',
      'Extend your arms forward or keep them at your sides.',
      'Keep your hips level — don\'t let the lifted hip rotate open.',
    ],
    breathwork: 'Find a steady gaze point (drishti). Breathe slowly to maintain balance.',
  },
  {
    id: 'crow-pose',
    name: 'Crow Pose',
    sanskritName: 'Bakasana',
    duration: '20 sec × 3',
    category: 'Arm Balance',
    level: 'Advanced',
    benefits: ['Builds arm and wrist strength', 'Develops core control', 'Builds confidence'],
    instructions: [
      'Squat with feet together. Place hands on the floor shoulder-width apart.',
      'Bend your elbows and place your knees on the backs of your upper arms.',
      'Lean forward, shifting weight into your hands until your feet lift off.',
      'Squeeze your knees into your arms and engage your core strongly.',
    ],
    breathwork: 'Take a deep breath before lifting. Hold your breath briefly as you balance, then breathe steadily.',
  },
  {
    id: 'pigeon-pose',
    name: 'Pigeon Pose',
    sanskritName: 'Eka Pada Rajakapotasana',
    duration: '90 sec each side',
    category: 'Hip Opener',
    level: 'Intermediate',
    benefits: ['Deep hip flexor and glute stretch', 'Releases emotional tension stored in hips', 'Improves external hip rotation'],
    instructions: [
      'From Downward Dog, bring your right knee forward toward your right wrist.',
      'Extend your left leg straight back; square your hips toward the front.',
      'Lower your torso over your front leg, resting on your forearms or forehead.',
      'Breathe into the tightness — don\'t force the stretch.',
    ],
    breathwork: 'Long, slow exhales to release tension. This pose can be intense — breathe through it.',
  },
]

const EVENING_FLOW: YogaPose[] = [
  {
    id: 'seated-forward-fold',
    name: 'Seated Forward Fold',
    sanskritName: 'Paschimottanasana',
    duration: '90 sec',
    category: 'Forward Bend',
    level: 'Beginner',
    benefits: ['Stretches hamstrings and lower back', 'Calms the nervous system', 'Relieves stress and anxiety'],
    instructions: [
      'Sit with legs extended. Flex your feet, pressing through your heels.',
      'Inhale to lengthen your spine; exhale to fold forward from the hips.',
      'Hold your feet, ankles, or shins — wherever you can reach without rounding your back.',
      'With each exhale, allow your torso to release a little deeper.',
    ],
    breathwork: 'Inhale to create length; exhale to fold deeper. Never force the stretch.',
  },
  {
    id: 'supine-twist',
    name: 'Supine Spinal Twist',
    sanskritName: 'Supta Matsyendrasana',
    duration: '90 sec each side',
    category: 'Twist',
    level: 'Beginner',
    benefits: ['Releases spinal tension', 'Massages abdominal organs', 'Calms the mind before sleep'],
    instructions: [
      'Lie on your back. Draw your right knee to your chest.',
      'Guide your right knee across your body to the left with your left hand.',
      'Extend your right arm out to the side; turn your gaze right.',
      'Keep both shoulders on the floor — don\'t force the twist.',
    ],
    breathwork: 'Breathe into your ribcage. Each exhale deepens the twist naturally.',
  },
  {
    id: 'legs-up-wall',
    name: 'Legs Up the Wall',
    sanskritName: 'Viparita Karani',
    duration: '5 min',
    category: 'Restorative',
    level: 'Beginner',
    benefits: ['Reduces leg fatigue and swelling', 'Calms the nervous system', 'Promotes sleep'],
    instructions: [
      'Sit sideways next to a wall. Swing your legs up as you lie back.',
      'Scoot your hips as close to the wall as comfortable.',
      'Rest your arms at your sides, palms facing up.',
      'Close your eyes and breathe naturally.',
    ],
    breathwork: 'Natural, effortless breathing. Let your body completely relax.',
  },
  {
    id: 'savasana',
    name: 'Corpse Pose',
    sanskritName: 'Savasana',
    duration: '5 min',
    category: 'Restorative',
    level: 'Beginner',
    benefits: ['Integrates the benefits of practice', 'Deeply relaxes the nervous system', 'Reduces stress and blood pressure'],
    instructions: [
      'Lie flat on your back, legs slightly apart, arms away from your body.',
      'Close your eyes and let your feet fall open naturally.',
      'Consciously relax each body part from your toes to the crown of your head.',
      'Do nothing. Simply be.',
    ],
    breathwork: 'Natural breathing only. Observe your breath without controlling it.',
  },
]

// ─── Sessions ──────────────────────────────────────────────────────────────────

const SESSIONS = [
  {
    id: 'morning',
    title: 'Morning Flow',
    emoji: '🌅',
    duration: '30 min',
    level: 'Beginner',
    description: 'Energise your body and set a positive tone for the day.',
    poses: MORNING_FLOW,
    color: '#f39c12',
  },
  {
    id: 'strength',
    title: 'Strength & Balance',
    emoji: '💪',
    duration: '45 min',
    level: 'Intermediate',
    description: 'Build functional strength and improve balance through challenging poses.',
    poses: STRENGTH_FLOW,
    color: colors.primary,
  },
  {
    id: 'evening',
    title: 'Evening Wind-Down',
    emoji: '🌙',
    duration: '25 min',
    level: 'Beginner',
    description: 'Release the tension of the day and prepare your body for deep sleep.',
    poses: EVENING_FLOW,
    color: '#8e44ad',
  },
]

const LEVEL_COLORS = {
  Beginner: colors.primary,
  Intermediate: colors.primary,
  Advanced: colors.error,
}

// ─── Component ─────────────────────────────────────────────────────────────────

export default function YogaDashboard() {
  const router = useRouter()
  const startSession = useWorkoutStore((s: any) => s.startSession)
  const todaysWorkout = useWorkoutStore((s: any) => s.todaysWorkout)
  const workoutHistory = useWorkoutStore((s: any) => s.workoutHistory)
  const setHistory = useWorkoutStore((s: any) => s.setHistory)

  const [selectedSession, setSelectedSession] = useState<string>('morning')
  const [expandedPose, setExpandedPose] = useState<string | null>(null)

  // Fetch real workout history on mount
  useEffect(() => {
    workoutService.getHistory(1, 5).then((res: any) => {
      const logs = res?.logs ?? res?.data?.logs ?? res?.data ?? []
      if (Array.isArray(logs) && logs.length > 0) setHistory(logs)
    }).catch(() => {})
  }, [])

  const activeSession = SESSIONS.find((s) => s.id === selectedSession)!

  // If real today's workout exists for yoga mode, use its exercises; else use static poses
  const realExercises = todaysWorkout?.exercises
  const useRealData = !!(realExercises?.length)

  const handleStartSession = () => {
    const exercises = useRealData
      ? realExercises.map((ex: any) => ({
          id: ex.id ?? ex._id ?? ex.exerciseId ?? String(Math.random()),
          name: ex.name ?? ex.poseName ?? 'Pose',
          sets: 1,
          reps: ex.duration ?? ex.reps ?? '60 sec',
          restSeconds: ex.restTime ?? 30,
          muscleGroup: ex.category ?? ex.muscleGroup ?? 'Yoga',
        }))
      : activeSession.poses.map((p) => ({
          id: p.id,
          name: p.name,
          sets: 1,
          reps: p.duration,
          restSeconds: 30,
          muscleGroup: p.category,
        }))
    startSession({ exercises, mode: 'yoga' })
    router.push('/workout/active')
  }

  // Real recent sessions
  const recentSessions = workoutHistory?.length
    ? workoutHistory.slice(-3).reverse().map((log: any) => ({
        date: log?.date ? new Date(log.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '—',
        focus: log?.focus ?? 'Yoga Session',
        duration: log?.durationMinutes ? `${log.durationMinutes} min` : '—',
      }))
    : []

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.push('/(tabs)/workout')} style={styles.backBtn}>
          <Text style={styles.backArrow}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>🧘 Yoga</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Session Selector */}
      <View style={styles.sessionSelector}>
        {SESSIONS.map((s) => (
          <TouchableOpacity
            key={s.id}
            onPress={() => { setSelectedSession(s.id); setExpandedPose(null) }}
            style={[
              styles.sessionChip,
              selectedSession === s.id && { backgroundColor: s.color },
            ]}
          >
            <Text style={styles.sessionEmoji}>{s.emoji}</Text>
            <Text
              style={[
                styles.sessionChipLabel,
                selectedSession === s.id && { color: '#fff' },
              ]}
            >
              {s.title}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Active Session Card */}
      <View style={[styles.sessionCard, { borderColor: activeSession.color }]}>
        <View style={styles.sessionCardTop}>
          <View>
            <Text style={styles.sessionTitle}>{activeSession.emoji} {activeSession.title}</Text>
            {useRealData && todaysWorkout?.focus && (
              <Text style={{ color: activeSession.color, fontSize: 12, fontWeight: '700', marginTop: 2 }}>
                🤖 AI: {todaysWorkout.focus}
              </Text>
            )}
            <Text style={styles.sessionDesc}>{activeSession.description}</Text>
            <View style={styles.sessionMeta}>
              <Text style={styles.sessionMetaText}>⏱ {activeSession.duration}</Text>
              <Text style={[styles.sessionMetaText, { marginLeft: 12 }]}>
                🧘 {useRealData ? realExercises.length : activeSession.poses.length} poses
              </Text>
              <View style={[styles.levelBadge, { backgroundColor: LEVEL_COLORS[activeSession.level as keyof typeof LEVEL_COLORS] + '22' }]}>
                <Text style={[styles.levelText, { color: LEVEL_COLORS[activeSession.level as keyof typeof LEVEL_COLORS] }]}>
                  {activeSession.level}
                </Text>
              </View>
            </View>
          </View>
        </View>
        <Button
          title={`▶  Begin ${activeSession.title}`}
          onPress={handleStartSession}
          fullWidth
          style={{ marginTop: 12 }}
        />
      </View>

      {/* Breathing Reminder */}
      <View style={styles.breathBox}>
        <Text style={styles.breathTitle}>🌬️ Pranayama Reminder</Text>
        <Text style={styles.breathText}>
          Breathe through your nose. Inhale to create space; exhale to release. Never force a pose — let your breath guide your depth.
        </Text>
      </View>

      {/* Pose List */}
      <Text style={styles.sectionTitle}>Poses in This Session</Text>
      {activeSession.poses.map((pose) => {
        const isExpanded = expandedPose === pose.id
        return (
          <View key={pose.id} style={styles.poseCard}>
            <TouchableOpacity
              onPress={() => setExpandedPose(isExpanded ? null : pose.id)}
              style={styles.poseRow}
              activeOpacity={0.7}
            >
              <View style={styles.poseLeft}>
                <Text style={styles.poseName}>{pose.name}</Text>
                <Text style={styles.poseSanskrit}>{pose.sanskritName}</Text>
                <Text style={styles.poseMeta}>{pose.category}</Text>
              </View>
              <View style={styles.poseRight}>
                <Text style={styles.poseDuration}>{pose.duration}</Text>
                <View style={[styles.levelDot, { backgroundColor: LEVEL_COLORS[pose.level] }]} />
                <Text style={styles.expandIcon}>{isExpanded ? '▲' : '▼'}</Text>
              </View>
            </TouchableOpacity>

            {isExpanded && (
              <View style={styles.poseDetails}>
                {/* Benefits */}
                <Text style={styles.detailTitle}>Benefits</Text>
                {pose.benefits.map((b, i) => (
                  <View key={i} style={styles.detailRow}>
                    <Text style={styles.detailBullet}>✦</Text>
                    <Text style={styles.detailText}>{b}</Text>
                  </View>
                ))}

                {/* Instructions */}
                <Text style={[styles.detailTitle, { marginTop: 12 }]}>How to Do It</Text>
                {pose.instructions.map((inst, i) => (
                  <View key={i} style={styles.detailRow}>
                    <Text style={styles.detailBullet}>{i + 1}.</Text>
                    <Text style={styles.detailText}>{inst}</Text>
                  </View>
                ))}

                {/* Breathwork */}
                <View style={styles.breathworkBox}>
                  <Text style={styles.breathworkTitle}>🌬️ Breathwork</Text>
                  <Text style={styles.breathworkText}>{pose.breathwork}</Text>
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
            <View key={i} style={{ flexDirection: 'row', justifyContent: 'space-between', marginHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.border }}>
              <View>
                <Text style={{ color: colors.textPrimary, fontWeight: '600' }}>{s.date}</Text>
                <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 2 }}>{s.focus}</Text>
              </View>
              <Text style={{ color: colors.textSecondary }}>⏱ {s.duration}</Text>
            </View>
          ))}
        </>
      )}

      {/* Benefits of Yoga */}
      <View style={styles.benefitsCard}>
        <Text style={styles.sectionTitle}>Why Yoga Works</Text>
        {[
          { icon: '🧠', text: 'Reduces cortisol (stress hormone) by up to 30%' },
          { icon: '💪', text: 'Builds functional strength without joint stress' },
          { icon: '🫁', text: 'Improves lung capacity and breathing efficiency' },
          { icon: '😴', text: 'Evening yoga improves sleep quality significantly' },
          { icon: '🔥', text: 'Increases metabolic rate and aids fat loss' },
        ].map((b, i) => (
          <View key={i} style={styles.benefitRow}>
            <Text style={styles.benefitIcon}>{b.icon}</Text>
            <Text style={styles.benefitText}>{b.text}</Text>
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

  sessionSelector: { flexDirection: 'row', padding: 12, gap: 8 },
  sessionChip: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 10,
    alignItems: 'center',
  },
  sessionEmoji: { fontSize: 20, marginBottom: 4 },
  sessionChipLabel: { fontSize: 11, fontWeight: '600', color: colors.textSecondary, textAlign: 'center' },

  sessionCard: {
    margin: 16,
    marginTop: 4,
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
  },
  sessionCardTop: { marginBottom: 4 },
  sessionTitle: { fontSize: 20, fontWeight: '800', color: colors.textPrimary },
  sessionDesc: { color: colors.textSecondary, marginTop: 6, lineHeight: 20 },
  sessionMeta: { flexDirection: 'row', alignItems: 'center', marginTop: 10 },
  sessionMetaText: { color: colors.textMuted, fontSize: 13 },
  levelBadge: { marginLeft: 12, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  levelText: { fontSize: 11, fontWeight: '700' },

  breathBox: {
    marginHorizontal: 16,
    backgroundColor: '#8e44ad18',
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
  },
  breathTitle: { color: '#8e44ad', fontWeight: '700', marginBottom: 6 },
  breathText: { color: colors.textSecondary, fontSize: 13, lineHeight: 18 },

  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 10,
  },

  poseCard: {
    marginHorizontal: 16,
    marginBottom: 8,
    backgroundColor: colors.surface,
    borderRadius: 12,
    overflow: 'hidden',
  },
  poseRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 14,
  },
  poseLeft: { flex: 1, marginRight: 12 },
  poseName: { fontSize: 15, fontWeight: '600', color: colors.textPrimary },
  poseSanskrit: { fontSize: 12, color: '#8e44ad', marginTop: 1, fontStyle: 'italic' },
  poseMeta: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  poseRight: { alignItems: 'flex-end' },
  poseDuration: { fontSize: 13, fontWeight: '700', color: '#f39c12' },
  levelDot: { width: 6, height: 6, borderRadius: 3, marginTop: 4 },
  expandIcon: { fontSize: 10, color: colors.textMuted, marginTop: 4 },

  poseDetails: {
    backgroundColor: colors.surfaceHighlight,
    padding: 14,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  detailTitle: { fontSize: 12, fontWeight: '700', color: colors.textSecondary, letterSpacing: 1, marginBottom: 8 },
  detailRow: { flexDirection: 'row', marginBottom: 6 },
  detailBullet: { color: '#8e44ad', fontWeight: '700', marginRight: 6, width: 18 },
  detailText: { flex: 1, color: colors.textSecondary, fontSize: 13, lineHeight: 18 },
  breathworkBox: {
    marginTop: 12,
    backgroundColor: '#8e44ad18',
    borderRadius: 8,
    padding: 10,
  },
  breathworkTitle: { color: '#8e44ad', fontWeight: '700', fontSize: 12, marginBottom: 4 },
  breathworkText: { color: colors.textSecondary, fontSize: 13, lineHeight: 18 },

  benefitsCard: {
    marginHorizontal: 16,
    marginTop: 8,
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
  },
  benefitRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 10 },
  benefitIcon: { fontSize: 18, marginRight: 10, width: 24 },
  benefitText: { flex: 1, color: colors.textSecondary, fontSize: 13, lineHeight: 18 },
})
