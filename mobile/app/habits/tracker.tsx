import React, { useEffect, useRef, useState, useCallback } from 'react'
import {
  View, Text, StyleSheet, TouchableOpacity, TextInput,
  ScrollView, ActivityIndicator, Platform, Animated
} from 'react-native'
import { StatusBar } from 'expo-status-bar'
import { SafeAreaView } from 'react-native-safe-area-context'
import * as Haptics from 'expo-haptics'
import { LinearGradient } from 'expo-linear-gradient'
import { useHabitsStore } from '../../src/store/habitsStore'
import habitsService from '../../src/services/habitsService'

// ─── Types ────────────────────────────────────────────────────────────────────

type SleepQuality = 'poor' | 'fair' | 'good' | 'excellent'
type MoodValue = 'very_bad' | 'bad' | 'neutral' | 'good' | 'very_good'

interface HabitLog {
  water:       { consumedMl: number; targetMl: number }
  sleep:       { hoursSlept: number; quality: SleepQuality }
  steps:       { achieved: number; target: number }
  mood:        MoodValue | null
  stressLevel: number
  screenTime:  { hours: number }
  habitStreaks?: {
    waterStreak?: number
    sleepStreak?: number
    stepsStreak?: number
  }
}

// ─── Constants ────────────────────────────────────────────────────────────────

const DEFAULT_HABITS: HabitLog = {
  water:       { consumedMl: 0, targetMl: 2500 },
  sleep:       { hoursSlept: 7, quality: 'good' },
  steps:       { achieved: 0, target: 8000 },
  mood:        null,
  stressLevel: 5,
  screenTime:  { hours: 0 },
}

const SLEEP_QUALITIES: { key: SleepQuality; label: string; emoji: string }[] = [
  { key: 'poor',      label: 'Poor',      emoji: '😫' },
  { key: 'fair',      label: 'Fair',      emoji: '😐' },
  { key: 'good',      label: 'Good',      emoji: '🙂' },
  { key: 'excellent', label: 'Excellent', emoji: '😊' },
]

const MOODS: { key: MoodValue; emoji: string; label: string; color: string }[] = [
  { key: 'very_bad',  emoji: '😫', label: 'Very Bad', color: '#FF3B30' },
  { key: 'bad',       emoji: '😕', label: 'Bad',      color: '#FF9F0A' },
  { key: 'neutral',   emoji: '😐', label: 'Neutral',  color: '#8E8E93' },
  { key: 'good',      emoji: '🙂', label: 'Good',     color: '#34C759' },
  { key: 'very_good', emoji: '😄', label: 'Very Good',color: '#FF6B00' },
]

// ─── Helpers ──────────────────────────────────────────────────────────────────

function clamp(val: number, min: number, max: number) {
  return Math.min(max, Math.max(min, val))
}

function GradientProgressBar({ value, colors, height = 8 }: { value: number; colors: string[]; height?: number }) {
  const pct = clamp(value, 0, 100)
  return (
    <View style={{ height, backgroundColor: '#2C2C2E', borderRadius: height / 2, overflow: 'hidden' }}>
      <LinearGradient
        colors={colors}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
        style={{ width: `${pct}%`, height, borderRadius: height / 2 }}
      />
    </View>
  )
}

function Stepper({ value, unit, onMinus, onPlus }: { value: number; unit: string; onMinus: () => void; onPlus: () => void }) {
  return (
    <View style={step.row}>
      <TouchableOpacity style={step.btn} onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); onMinus(); }} activeOpacity={0.7}>
        <Text style={step.btnText}>−</Text>
      </TouchableOpacity>
      <View style={step.valWrap}>
        <Text style={step.val}>{value}</Text>
        <Text style={step.unit}>{unit}</Text>
      </View>
      <TouchableOpacity style={step.btn} onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); onPlus(); }} activeOpacity={0.7}>
        <Text style={step.btnText}>+</Text>
      </TouchableOpacity>
    </View>
  )
}
const step = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginVertical: 16 },
  btn: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#2C2C2E', alignItems: 'center', justifyContent: 'center' },
  btnText: { fontSize: 20, fontFamily: 'Poppins_700Bold', color: '#FF6B00', marginTop: -2 },
  valWrap: { alignItems: 'center', marginHorizontal: 32, minWidth: 80 },
  val: { fontFamily: 'Poppins_800ExtraBold', fontSize: 36, color: '#FFF' },
  unit: { fontFamily: 'Poppins_400Regular', fontSize: 16, color: '#8E8E93', marginTop: -4 }
})

// ─── Main Screen ──────────────────────────────────────────────────────────────

export default function HabitsTracker() {
  const setTodaysHabits = useHabitsStore((s: any) => s.setTodaysHabits)

  const [habits, setHabits]   = useState<HabitLog>(DEFAULT_HABITS)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving]   = useState(false)
  const [saved, setSaved]     = useState(false)
  
  const [editingSteps, setEditingSteps] = useState(false)
  const [stepsInput, setStepsInput]     = useState('')

  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // ── Load on mount ───────────────────────────────────────────────────────────
  useEffect(() => {
    ;(async () => {
      setLoading(true)
      try {
        const data = await habitsService.getTodaysHabits() as any
        const log = data?.habits ?? data?.log ?? data
        if (log) {
          setHabits({
            water:       { consumedMl: log.water?.consumedMl ?? 0, targetMl: log.water?.targetMl ?? 2500 },
            sleep:       { hoursSlept: log.sleep?.hoursSlept ?? 7, quality: log.sleep?.quality ?? 'good' },
            steps:       { achieved: log.steps?.achieved ?? 0, target: log.steps?.target ?? 8000 },
            mood:        log.mood ?? null,
            stressLevel: log.stressLevel ?? 5,
            screenTime:  { hours: log.screenTime?.hours ?? 0 },
            habitStreaks: log.habitStreaks,
          })
          setTodaysHabits(log)
        }
      } catch { /* show defaults */ }
      setLoading(false)
    })()
  }, [])

  // ── Debounced save ──────────────────────────────────────────────────────────
  const scheduleSave = useCallback((updated: HabitLog) => {
    if (saveTimer.current) clearTimeout(saveTimer.current)
    setSaved(false)
    saveTimer.current = setTimeout(async () => {
      setSaving(true)
      try {
        await habitsService.updateHabit({
          water:       { consumedMl: updated.water.consumedMl, targetMl: updated.water.targetMl },
          sleep:       { hoursSlept: updated.sleep.hoursSlept, quality: updated.sleep.quality },
          steps:       { achieved: updated.steps.achieved, target: updated.steps.target },
          mood:        updated.mood,
          stressLevel: updated.stressLevel,
          screenTime:  { hours: updated.screenTime.hours },
        })
        setTodaysHabits(updated)
        setSaved(true)
        setTimeout(() => setSaved(false), 2000)
      } catch { /* silent */ }
      setSaving(false)
    }, 1500)
  }, [])

  const update = useCallback((patch: Partial<HabitLog>) => {
    Haptics.selectionAsync()
    setHabits((prev) => {
      const next = { ...prev, ...patch }
      scheduleSave(next)
      return next
    })
  }, [scheduleSave])

  const updateWater = (ml: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
    update({ water: { ...habits.water, consumedMl: clamp(habits.water.consumedMl + ml, 0, 9999) } })
  }

  const today = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })
  const streaks = habits.habitStreaks

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <StatusBar style="light" backgroundColor="#000000" />
        <ActivityIndicator size="large" color="#FF6B00" />
      </View>
    )
  }

  // ── Water derived ───────────────────────────────────────────────────────────
  const waterTarget  = habits.water.targetMl
  const waterMl      = habits.water.consumedMl
  const waterPct     = Math.min(100, (waterMl / waterTarget) * 100)
  const dropMl       = waterTarget / 10
  const filledDrops  = Math.floor(waterMl / dropMl)

  // ── Steps derived ───────────────────────────────────────────────────────────
  const stepsTarget  = habits.steps.target
  const stepsAchieved = habits.steps.achieved
  const stepsPct     = Math.min(100, (stepsAchieved / stepsTarget) * 100)

  // ── Stress label ────────────────────────────────────────────────────────────
  const stressLabel = habits.stressLevel <= 3 ? 'Low 🟢' : habits.stressLevel <= 6 ? 'Moderate 🟡' : 'High 🔴'

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar style="light" backgroundColor="#000000" />

      {/* ── Header ── */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Daily Habits</Text>
          <Text style={styles.headerDate}>{today}</Text>
        </View>
        <View style={styles.saveIndicator}>
          {saving ? (
            <Text style={styles.savingText}><Text style={{ color: '#FF6B00' }}>●</Text> Saving...</Text>
          ) : saved ? (
            <Text style={styles.savingText}><Text style={{ color: '#34C759' }}>●</Text> Saved</Text>
          ) : null}
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>

        {/* ══════════════════════════════════════════════════════════════════
            STREAK SUMMARY BAR
        ══════════════════════════════════════════════════════════════════ */}
        <LinearGradient colors={['#1C1C1E', '#2C2C2E']} style={styles.streakCard}>
          {[
            { icon: '💧', val: streaks?.waterStreak ?? 0, label: 'Water' },
            { icon: '😴', val: streaks?.sleepStreak ?? 0, label: 'Sleep' },
            { icon: '👟', val: streaks?.stepsStreak ?? 0, label: 'Steps' },
          ].map((s, i) => (
            <View key={i} style={styles.streakItem}>
              <Text style={{ fontSize: 18, marginBottom: 4 }}>{s.icon}</Text>
              <Text style={styles.streakVal}>{s.val} days</Text>
              <Text style={styles.streakLabel}>{s.label}</Text>
            </View>
          ))}
        </LinearGradient>

        {/* ══════════════════════════════════════════════════════════════════
            WATER CARD
        ══════════════════════════════════════════════════════════════════ */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.cardTitle}>💧 Water</Text>
            <Text style={styles.cardSubtitle}>
              <Text style={{ color: '#FF6B00' }}>{waterMl.toLocaleString()}</Text> / {waterTarget.toLocaleString()} ml
            </Text>
          </View>

          <GradientProgressBar value={waterPct} colors={['#0A84FF', '#56CCF2']} />

          {/* Drop icons */}
          <View style={styles.dropsRow}>
            {Array.from({ length: 10 }).map((_, i) => (
              <TouchableOpacity
                key={i}
                onPress={() => {
                  const newMl = i < filledDrops ? i * dropMl : (i + 1) * dropMl
                  update({ water: { ...habits.water, consumedMl: clamp(newMl, 0, 9999) } })
                }}
              >
                <Text style={{ fontSize: 20, opacity: i < filledDrops ? 1 : 0.3, color: i < filledDrops ? '#0A84FF' : '#2C2C2E' }}>
                  {i < filledDrops ? '💧' : '💧'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Quick add */}
          <View style={styles.quickRow}>
            {[250, 500, 750, 1000].map((ml) => (
              <TouchableOpacity key={ml} style={styles.quickPill} onPress={() => updateWater(ml)} activeOpacity={0.75}>
                <Text style={styles.quickPillText}>+{ml >= 1000 ? '1L' : `${ml}ml`}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* ══════════════════════════════════════════════════════════════════
            SLEEP CARD
        ══════════════════════════════════════════════════════════════════ */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.cardTitle}>😴 Sleep</Text>
            <Text style={[styles.cardSubtitle, { color: '#FF6B00' }]}>{habits.sleep.hoursSlept} hrs</Text>
          </View>

          <Stepper 
            value={habits.sleep.hoursSlept} unit="hrs"
            onMinus={() => update({ sleep: { ...habits.sleep, hoursSlept: clamp(habits.sleep.hoursSlept - 0.5, 0, 14) } })}
            onPlus={() => update({ sleep: { ...habits.sleep, hoursSlept: clamp(habits.sleep.hoursSlept + 0.5, 0, 14) } })}
          />

          <View style={styles.pillsRow}>
            {SLEEP_QUALITIES.map((q) => {
              const isSelected = habits.sleep.quality === q.key
              return (
                <TouchableOpacity
                  key={q.key}
                  style={[styles.qualityPill, isSelected && { backgroundColor: '#FF6B00' }]}
                  onPress={() => update({ sleep: { ...habits.sleep, quality: q.key } })}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.qualityPillText, isSelected && { color: '#fff' }]}>
                    {q.emoji} {q.label}
                  </Text>
                </TouchableOpacity>
              )
            })}
          </View>

          {habits.sleep.hoursSlept >= 7 && (habits.sleep.quality === 'good' || habits.sleep.quality === 'excellent') && (
            <Text style={[styles.feedbackText, { color: '#34C759' }]}>🔋 Recovery optimized</Text>
          )}
          {habits.sleep.hoursSlept < 6 && (
            <Text style={[styles.feedbackText, { color: '#FF6B00' }]}>⚠️ Rest more tonight</Text>
          )}
        </View>

        {/* ══════════════════════════════════════════════════════════════════
            STEPS CARD
        ══════════════════════════════════════════════════════════════════ */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.cardTitle}>👟 Steps</Text>
            <Text style={styles.cardSubtitle}>
              <Text style={{ color: '#FF6B00' }}>{stepsAchieved.toLocaleString()}</Text> / {stepsTarget.toLocaleString()}
            </Text>
          </View>

          <View style={styles.stepsWrap}>
            {editingSteps ? (
              <TextInput
                style={styles.stepsInput}
                value={stepsInput}
                onChangeText={setStepsInput}
                keyboardType="numeric"
                autoFocus
                onBlur={() => {
                  const s = parseInt(stepsInput)
                  if (!isNaN(s)) update({ steps: { ...habits.steps, achieved: clamp(s, 0, 99999) } })
                  setEditingSteps(false)
                }}
                onSubmitEditing={() => {
                  const s = parseInt(stepsInput)
                  if (!isNaN(s)) update({ steps: { ...habits.steps, achieved: clamp(s, 0, 99999) } })
                  setEditingSteps(false)
                }}
              />
            ) : (
              <TouchableOpacity onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setEditingSteps(true); setStepsInput(String(stepsAchieved)) }} activeOpacity={0.8}>
                <Text style={styles.stepsLarge}>{stepsAchieved.toLocaleString()}</Text>
              </TouchableOpacity>
            )}
          </View>

          {stepsPct >= 100 ? (
            <View style={styles.goalAchievedBox}>
              <Text style={styles.goalAchievedText}>🎉 Goal Achieved!</Text>
            </View>
          ) : (
            <>
              <GradientProgressBar value={stepsPct} colors={['#34C759', '#34C759']} />
              <Text style={styles.pctText}>{Math.round(stepsPct)}% of daily goal</Text>
            </>
          )}

          {!editingSteps && (
            <View style={styles.quickRow}>
              {[500, 1000, 2000, 5000].map((n) => (
                <TouchableOpacity
                  key={n} style={styles.quickPill}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
                    update({ steps: { ...habits.steps, achieved: clamp(stepsAchieved + n, 0, 99999) } })
                  }}
                >
                  <Text style={styles.quickPillText}>+{n >= 1000 ? `${n / 1000}k` : n}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        {/* ══════════════════════════════════════════════════════════════════
            MOOD CARD
        ══════════════════════════════════════════════════════════════════ */}
        <View style={styles.card}>
          <Text style={styles.cardTitleH4}>How are you feeling?</Text>
          <View style={styles.moodRow}>
            {MOODS.map((m) => {
              const isSelected = habits.mood === m.key
              return (
                <TouchableOpacity
                  key={m.key}
                  style={styles.moodBtn}
                  onPress={() => update({ mood: m.key })}
                  activeOpacity={0.8}
                >
                  <View style={[
                    styles.moodBox, 
                    isSelected && { backgroundColor: m.color + '30', borderColor: m.color, borderWidth: 2, transform: [{scale: 1.15}] }
                  ]}>
                    <Text style={styles.moodEmoji}>{m.emoji}</Text>
                  </View>
                  <Text style={styles.moodLabel}>{m.label}</Text>
                </TouchableOpacity>
              )
            })}
          </View>
        </View>

        {/* ══════════════════════════════════════════════════════════════════
            STRESS CARD
        ══════════════════════════════════════════════════════════════════ */}
        <View style={styles.card}>
          <Text style={styles.cardTitleH4}>Stress Level</Text>
          <Text style={styles.stressSubtitle}>
            <Text style={{ fontFamily: 'Poppins_700Bold', color: '#FFF' }}>{habits.stressLevel}</Text> - {stressLabel}
          </Text>

          <View style={styles.stressSliderWrap}>
            <LinearGradient
              colors={['#34C759', '#FF9F0A', '#FF3B30']}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
              style={styles.stressTrack}
            />
            {/* Absolute Thumb */}
            <View style={[styles.stressThumb, { left: `${((habits.stressLevel - 1) / 9) * 100}%`, transform: [{translateX: -12}] }]} />
            
            {/* Invisible touch segments */}
            <View style={styles.absoluteFillObjectRow}>
              {Array.from({ length: 10 }).map((_, i) => (
                <TouchableOpacity
                  key={i}
                  style={styles.stressSegment}
                  onPress={() => {
                    Haptics.selectionAsync()
                    update({ stressLevel: i + 1 })
                  }}
                />
              ))}
            </View>
          </View>
        </View>

        {/* ══════════════════════════════════════════════════════════════════
            SCREEN TIME CARD
        ══════════════════════════════════════════════════════════════════ */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.cardTitle}>📱 Screen Time</Text>
            <Text style={styles.cardSubtitle}>{habits.screenTime.hours} hrs</Text>
          </View>
          
          <Stepper 
            value={habits.screenTime.hours} unit="hrs"
            onMinus={() => update({ screenTime: { hours: clamp(habits.screenTime.hours - 0.5, 0, 16) } })}
            onPlus={() => update({ screenTime: { hours: clamp(habits.screenTime.hours + 0.5, 0, 16) } })}
          />

          {habits.screenTime.hours > 4 && (
            <Text style={[styles.feedbackText, { color: '#FF6B00' }]}>⚠️ Consider taking a digital break</Text>
          )}
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  )
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000000' },
  scrollContent: { padding: 16 },

  // Header
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start',
    paddingHorizontal: 20, paddingTop: 16, paddingBottom: 16,
    backgroundColor: '#000000',
  },
  headerTitle: { fontSize: 28, fontFamily: 'Poppins_700Bold', color: '#FFFFFF' },
  headerDate:  { fontSize: 13, fontFamily: 'Poppins_400Regular', color: '#8E8E93', marginTop: -4 },
  saveIndicator: { flexDirection: 'row', alignItems: 'center', marginTop: 10 },
  savingText: { fontFamily: 'Poppins_400Regular', fontSize: 12, color: '#8E8E93' },

  // Streak Card
  streakCard: {
    borderRadius: 20, padding: 16, marginBottom: 16,
    flexDirection: 'row', justifyContent: 'space-between'
  },
  streakItem: { alignItems: 'center', flex: 1 },
  streakVal: { fontFamily: 'Poppins_700Bold', fontSize: 18, color: '#FF6B00' },
  streakLabel: { fontFamily: 'Poppins_400Regular', fontSize: 11, color: '#8E8E93' },

  // Standard Card
  card: { backgroundColor: '#1C1C1E', borderRadius: 20, padding: 20, marginBottom: 12 },
  cardHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  cardTitle: { fontSize: 16, fontFamily: 'Poppins_600SemiBold', color: '#FFFFFF' },
  cardSubtitle:  { fontSize: 14, fontFamily: 'Poppins_500Medium', color: '#8E8E93' },
  cardTitleH4: { fontSize: 18, fontFamily: 'Poppins_600SemiBold', color: '#FFFFFF', marginBottom: 12 },

  // Progress
  pctText: { fontSize: 12, fontFamily: 'Poppins_400Regular', color: '#8E8E93', marginTop: 8 },

  // Water
  dropsRow: { flexDirection: 'row', justifyContent: 'space-between', marginVertical: 16 },
  quickRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, marginTop: 4 },
  quickPill: {
    flex: 1, backgroundColor: '#2C2C2E', borderRadius: 20, paddingVertical: 10, alignItems: 'center'
  },
  quickPillText: { color: '#FF6B00', fontFamily: 'Poppins_600SemiBold', fontSize: 13 },

  // Sleep
  pillsRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap', justifyContent: 'center' },
  qualityPill: {
    backgroundColor: '#2C2C2E', borderRadius: 20, paddingVertical: 8, paddingHorizontal: 14,
  },
  qualityPillText: { color: '#8E8E93', fontFamily: 'Poppins_600SemiBold', fontSize: 13 },
  feedbackText: { fontFamily: 'Poppins_500Medium', fontSize: 13, marginTop: 16, textAlign: 'center' },

  // Steps
  stepsWrap: { alignItems: 'center', marginVertical: 8 },
  stepsLarge: { fontSize: 56, fontFamily: 'Poppins_900Black', color: '#FFFFFF', textAlign: 'center' },
  stepsInput: { 
    fontSize: 56, fontFamily: 'Poppins_900Black', color: '#FFFFFF', textAlign: 'center', 
    minWidth: 200, borderBottomWidth: 2, borderBottomColor: '#FF6B00' 
  },
  goalAchievedBox: { backgroundColor: '#34C75922', borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
  goalAchievedText: { fontFamily: 'Poppins_700Bold', color: '#34C759', fontSize: 14 },

  // Mood
  moodRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
  moodBtn: { alignItems: 'center', flex: 1 },
  moodBox: {
    width: 60, height: 60, borderRadius: 30,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  moodEmoji: { fontSize: 32 },
  moodLabel: { fontSize: 10, fontFamily: 'Poppins_400Regular', color: '#8E8E93', marginTop: 8, textAlign: 'center' },

  // Stress
  stressSubtitle: { fontSize: 15, fontFamily: 'Poppins_500Medium', color: '#8E8E93', marginBottom: 24 },
  stressSliderWrap: { height: 40, justifyContent: 'center', position: 'relative' },
  stressTrack: { height: 12, borderRadius: 6, width: '100%' },
  stressThumb: { 
    position: 'absolute', width: 24, height: 24, borderRadius: 12, backgroundColor: '#FFFFFF', 
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.3, shadowRadius: 4, elevation: 5 
  },
  absoluteFillObjectRow: { ...StyleSheet.absoluteFillObject, flexDirection: 'row' },
  stressSegment: { flex: 1, height: '100%' }
})
