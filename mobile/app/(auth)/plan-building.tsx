import React, { useEffect, useRef, useState } from 'react'
import {
  View,
  Text,
  StyleSheet,
  Animated,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Dimensions,
} from 'react-native'
import { useRouter } from 'expo-router'
import colors from '../../src/theme/colors'
import workoutService from '../../src/services/workoutService'
import dietService from '../../src/services/dietService'
import { useWorkoutStore } from '../../src/store/workoutStore'
import { useDietStore } from '../../src/store/dietStore'
import { useAuthStore } from '../../src/store/authStore'

const { height: SCREEN_HEIGHT } = Dimensions.get('window')

// ─── Step data ────────────────────────────────────────────────────────────────

const STEPS = [
  { icon: '🤖', label: 'Analyzing your data...' },
  { icon: '💪', label: 'Building your workout...' },
  { icon: '🥗', label: 'Creating your meal plan...' },
  { icon: '✨', label: 'Personalizing everything...' },
]

// ─── Helpers ──────────────────────────────────────────────────────────────────

function calcBMI(weight?: number, height?: number): string {
  if (!weight || !height) return '—'
  const h = height / 100
  return (weight / (h * h)).toFixed(1)
}

function fmt(val?: string, sep = '_'): string {
  if (!val) return '—'
  return val.replace(new RegExp(sep, 'g'), ' ').replace(/\b\w/g, c => c.toUpperCase())
}

// ─── Info card ────────────────────────────────────────────────────────────────

interface InfoCardProps {
  icon: string
  title: string
  rows: { label: string; value: string }[]
  anim: Animated.Value
}

function InfoCard({ icon, title, rows, anim }: InfoCardProps) {
  const translateY = anim.interpolate({ inputRange: [0, 1], outputRange: [40, 0] })
  const opacity = anim.interpolate({ inputRange: [0, 1], outputRange: [0, 1] })
  return (
    <Animated.View style={[styles.infoCard, { transform: [{ translateY }], opacity }]}>
      <View style={styles.infoCardHeader}>
        <Text style={styles.infoCardIcon}>{icon}</Text>
        <Text style={styles.infoCardTitle}>{title}</Text>
      </View>
      {rows.map((row, i) => (
        <View key={i} style={[styles.infoRow, i === rows.length - 1 && { borderBottomWidth: 0 }]}>
          <Text style={styles.infoLabel}>{row.label}</Text>
          <Text style={styles.infoValue}>{row.value}</Text>
        </View>
      ))}
    </Animated.View>
  )
}

// ─── Main screen ──────────────────────────────────────────────────────────────

export default function PlanBuildingScreen() {
  const router = useRouter()
  const user = useAuthStore((s: any) => s.user)
  const setActivePlan = useWorkoutStore((s: any) => s.setActivePlan)
  const setDietPlan = useDietStore((s: any) => s.setActivePlan)

  const [currentStep, setCurrentStep] = useState(0)
  const [showCards, setShowCards] = useState(false)
  const [failed, setFailed] = useState(false)
  const [retrying, setRetrying] = useState(false)
  const [errorMessage, setErrorMessage] = useState('We couldn\'t connect to our AI service.')

  // ── Animations ──────────────────────────────────────────────────────────────
  const iconFade = useRef(new Animated.Value(1)).current
  const iconScale = useRef(new Animated.Value(1)).current
  const progressAnim = useRef(new Animated.Value(0)).current
  const orbPulse = useRef(new Animated.Value(0)).current
  const cardAnims = useRef([0, 1, 2, 3].map(() => new Animated.Value(0))).current

  // Orb pulse
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(orbPulse, { toValue: 1, duration: 1800, useNativeDriver: true }),
        Animated.timing(orbPulse, { toValue: 0, duration: 1800, useNativeDriver: true }),
      ])
    )
    loop.start()
    return () => loop.stop()
  }, [])

  // Progress bar fills over 8 seconds
  useEffect(() => {
    if (failed) return
    Animated.timing(progressAnim, {
      toValue: 1,
      duration: 8000,
      useNativeDriver: false,
    }).start()
  }, [failed])

  // Step cycling — every 2 seconds with fade/scale transition
  useEffect(() => {
    if (failed) return
    const timers: ReturnType<typeof setTimeout>[] = []
    STEPS.forEach((_, i) => {
      if (i === 0) return
      timers.push(
        setTimeout(() => {
          Animated.parallel([
            Animated.timing(iconFade, { toValue: 0, duration: 180, useNativeDriver: true }),
            Animated.timing(iconScale, { toValue: 0.65, duration: 180, useNativeDriver: true }),
          ]).start(() => {
            setCurrentStep(i)
            Animated.parallel([
              Animated.timing(iconFade, { toValue: 1, duration: 280, useNativeDriver: true }),
              Animated.spring(iconScale, { toValue: 1, useNativeDriver: true, tension: 80, friction: 6 }),
            ]).start()
          })
        }, i * 2000)
      )
    })
    return () => timers.forEach(clearTimeout)
  }, [failed])

  // Show personalization cards after 2 seconds, staggered slide-in
  useEffect(() => {
    const t = setTimeout(() => {
      setShowCards(true)
      cardAnims.forEach((anim, i) => {
        setTimeout(() => {
          Animated.spring(anim, { toValue: 1, useNativeDriver: true, tension: 60, friction: 8 }).start()
        }, i * 160)
      })
    }, 2000)
    return () => clearTimeout(t)
  }, [])

  const isMounted = useRef(true)
  useEffect(() => {
    isMounted.current = true
    return () => { isMounted.current = false }
  }, [])

  // ── Generation ──────────────────────────────────────────────────────────────
  const generate = async () => {
    setFailed(false)
    setErrorMessage('We couldn\'t connect to our AI service.')
    const startTime = Date.now()

    const [workoutResult, dietResult] = await Promise.allSettled([
      workoutService.generatePlan(),
      dietService.generatePlan(),
    ])

    if (!isMounted.current) return

    // Store results
    if (workoutResult.status === 'fulfilled' && workoutResult.value) {
      setActivePlan(workoutResult.value)
    }
    if (dietResult.status === 'fulfilled' && dietResult.value) {
      setDietPlan(dietResult.value)
    }

    // Any failed request should show an error instead of navigating silently
    if (workoutResult.status === 'rejected' || dietResult.status === 'rejected') {
      const failedResult = workoutResult.status === 'rejected' ? workoutResult : dietResult
      const message = failedResult.status === 'rejected' && failedResult.reason
        ? (failedResult.reason.message || failedResult.reason || 'Could not generate your plan.')
        : 'Could not generate your plan.'
      setErrorMessage(String(message))
      setFailed(true)
      setRetrying(false)
      return
    }

    // Enforce minimum 4 second display then navigate
    const elapsed = Date.now() - startTime
    const wait = Math.max(0, 4000 - elapsed)
    setTimeout(() => {
      if (isMounted.current) {
        router.replace('/(tabs)/home' as any)
      }
    }, wait)
  }

  useEffect(() => { generate() }, [])

  const handleRetry = () => {
    setRetrying(true)
    setFailed(false)
    setCurrentStep(0)
    progressAnim.setValue(0)
    Animated.timing(progressAnim, {
      toValue: 1,
      duration: 8000,
      useNativeDriver: false,
    }).start()
    generate()
  }

  const handleSkip = () => {
    router.replace({ pathname: '/(tabs)/home', params: { firstTime: 'true' } } as any)
  }

  // ── Interpolations ──────────────────────────────────────────────────────────
  const orbScale = orbPulse.interpolate({ inputRange: [0, 1], outputRange: [0.88, 1.12] })
  const orbOpacity = orbPulse.interpolate({ inputRange: [0, 1], outputRange: [0.12, 0.28] })
  const progressWidth = progressAnim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] })

  // ── Card data from real user profile ────────────────────────────────────────
  const bmi = calcBMI(user?.weight, user?.height)
  const injuries = (user?.injuries ?? []).filter((i: any) => i.bodyPart !== 'no_injuries')

  const cardData = [
    {
      icon: '📊',
      title: 'Based on your stats',
      rows: [
        { label: 'Height', value: user?.height ? `${user.height} cm` : '—' },
        { label: 'Weight', value: user?.weight ? `${user.weight} kg` : '—' },
        { label: 'BMI', value: bmi },
        { label: 'Goal', value: fmt(user?.fitnessGoal) },
      ],
    },
    {
      icon: '🏋️',
      title: 'Your training style',
      rows: [
        { label: 'Primary mode', value: fmt(user?.workoutMode) },
        { label: 'Days / week', value: user?.weeklyWorkoutDays ? `${user.weeklyWorkoutDays} days` : '—' },
        { label: 'Session', value: user?.sessionDuration ? `${user.sessionDuration} min` : '—' },
        { label: 'Level', value: fmt(user?.experienceLevel) },
      ],
    },
    {
      icon: '🥗',
      title: 'Your food preferences',
      rows: [
        { label: 'Diet type', value: fmt(user?.dietType) },
        { label: 'Region', value: fmt(user?.region) },
        { label: 'Budget', value: user?.dailyFoodBudget ? `₹${user.dailyFoodBudget}/day` : '—' },
      ],
    },
    {
      icon: '⚕️',
      title: 'Your safety profile',
      rows:
        injuries.length > 0
          ? injuries.map((inj: any) => ({
              label: fmt(inj.bodyPart),
              value: fmt(inj.severity),
            }))
          : [{ label: 'Injuries', value: 'No injuries ✓' }],
    },
  ]

  const step = STEPS[currentStep]

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={colors.background} />

      {/* Pulsing background orb */}
      <Animated.View
        style={[styles.orb, { transform: [{ scale: orbScale }], opacity: orbOpacity }]}
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        {/* ── Top 40% — animated icon + progress ── */}
        <View style={[styles.topSection, { minHeight: SCREEN_HEIGHT * 0.42 }]}>
          <Animated.View
            style={[styles.iconWrap, { opacity: iconFade, transform: [{ scale: iconScale }] }]}
          >
            <Text style={styles.stepEmoji}>{step.icon}</Text>
          </Animated.View>

          <Text style={styles.title}>Building Your Plan</Text>

          <Animated.Text style={[styles.stepLabel, { opacity: iconFade }]}>
            {step.label}
          </Animated.Text>

          <View style={styles.progressTrack}>
            <Animated.View style={[styles.progressFill, { width: progressWidth }]} />
          </View>

          <View style={styles.dotsRow}>
            {STEPS.map((_, i) => (
              <View
                key={i}
                style={[
                  styles.dot,
                  i === currentStep && styles.dotActive,
                  i < currentStep && styles.dotDone,
                ]}
              />
            ))}
          </View>
        </View>

        {/* ── Error state ── */}
        {failed && (
          <View style={styles.errorBox}>
            <Text style={styles.errorTitle}>Oops! Something went wrong</Text>
            <Text style={styles.errorSub}>{errorMessage}</Text>
            <TouchableOpacity style={styles.retryBtn} onPress={handleRetry} activeOpacity={0.85}>
              <Text style={styles.retryBtnText}>{retrying ? 'Retrying…' : 'Retry'}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.skipBtn} onPress={handleSkip} activeOpacity={0.7}>
              <Text style={styles.skipBtnText}>Skip for now</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ── Personalization cards (appear after 2s) ── */}
        {showCards && !failed && (
          <View style={styles.cardsSection}>
            <Text style={styles.cardsSectionTitle}>While we build your plan…</Text>
            {cardData.map((card, i) => (
              <InfoCard
                key={i}
                icon={card.icon}
                title={card.title}
                rows={card.rows}
                anim={cardAnims[i]}
              />
            ))}
            <View style={{ height: 40 }} />
          </View>
        )}
      </ScrollView>
    </View>
  )
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  orb: {
    position: 'absolute',
    width: 360,
    height: 360,
    borderRadius: 180,
    backgroundColor: colors.primary,
    top: -80,
    alignSelf: 'center',
  },
  scroll: { flex: 1 },
  scrollContent: { flexGrow: 1 },

  // Top section
  topSection: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingTop: 72,
    paddingBottom: 24,
  },
  iconWrap: {
    width: 116,
    height: 116,
    borderRadius: 58,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 28,
    borderWidth: 1.5,
    borderColor: colors.border,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.35,
    shadowRadius: 24,
    elevation: 10,
  },
  stepEmoji: { fontSize: 54 },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.textPrimary,
    letterSpacing: 0.3,
    marginBottom: 10,
    textAlign: 'center',
  },
  stepLabel: {
    fontSize: 15,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: 28,
    minHeight: 22,
  },
  progressTrack: {
    width: '100%',
    height: 6,
    backgroundColor: colors.surfaceHighlight,
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 14,
  },
  progressFill: {
    height: 6,
    backgroundColor: colors.primary,
    borderRadius: 3,
  },
  dotsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.surfaceHighlight,
  },
  dotActive: {
    backgroundColor: colors.primary,
    width: 22,
    borderRadius: 4,
  },
  dotDone: {
    backgroundColor: colors.primary,
  },

  // Error
  errorBox: {
    alignItems: 'center',
    paddingHorizontal: 32,
    paddingVertical: 24,
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 8,
    textAlign: 'center',
  },
  errorSub: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 20,
  },
  retryBtn: {
    backgroundColor: colors.primary,
    paddingVertical: 14,
    paddingHorizontal: 48,
    borderRadius: 14,
    marginBottom: 12,
    width: '100%',
    alignItems: 'center',
  },
  retryBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  skipBtn: {
    paddingVertical: 12,
    width: '100%',
    alignItems: 'center',
  },
  skipBtnText: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: '600',
  },

  // Cards
  cardsSection: {
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  cardsSectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textMuted,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    marginBottom: 14,
    paddingHorizontal: 4,
  },
  infoCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  infoCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  infoCardIcon: { fontSize: 20, marginRight: 10 },
  infoCardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  infoLabel: {
    fontSize: 13,
    color: colors.textMuted,
  },
  infoValue: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
    textAlign: 'right',
    flex: 1,
    marginLeft: 12,
  },
})
