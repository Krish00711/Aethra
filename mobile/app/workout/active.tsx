import React, { useEffect, useRef, useState } from 'react'
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  Modal, Vibration, StatusBar, Animated, Dimensions, ImageBackground, Image
} from 'react-native'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { LinearGradient } from 'expo-linear-gradient'
import Svg, { Circle } from 'react-native-svg'

import { useWorkoutStore } from '../../src/store/workoutStore'
import workoutService from '../../src/services/workoutService'
import Button from '../../src/components/ui/Button'
import Badge from '../../src/components/ui/Badge'
import colors from '../../src/theme/colors'
import { typography } from '../../src/theme/typography'

const { width: SW, height: SH } = Dimensions.get('window')

// ─── Helpers ──────────────────────────────────────────────────────────────────
function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}

const CIRCLE_RADIUS = 100
const CIRCLE_CIRCUMFERENCE = 2 * Math.PI * CIRCLE_RADIUS

// ─── Component ────────────────────────────────────────────────────────────────
export default function ActiveWorkoutScreen() {
  const router = useRouter()

  // Store
  const currentSession = useWorkoutStore((s: any) => s.currentSession)
  const completeSet = useWorkoutStore((s: any) => s.completeSet)
  const nextExercise = useWorkoutStore((s: any) => s.nextExercise)
  const startRest = useWorkoutStore((s: any) => s.startRest)
  const decrementRest = useWorkoutStore((s: any) => s.decrementRest)
  const endSession = useWorkoutStore((s: any) => s.endSession)
  const todaysWorkout = useWorkoutStore((s: any) => s.todaysWorkout)

  // Local state
  const [weight, setWeight] = useState(0)
  const [reps, setReps] = useState(10)
  const [showExitConfirm, setShowExitConfirm] = useState(false)
  const [workoutDone, setWorkoutDone] = useState(false)
  const [saving, setSaving] = useState(false)
  const [workoutImage, setWorkoutImage] = useState<string | null>(null)
  
  // Animation
  const bottomSheetY = useRef(new Animated.Value(SH)).current
  const celebAnim = useRef(new Animated.Value(0)).current

  // ── Unsplash Image Fetch ──
  useEffect(() => {
    if (currentSession) {
      const focus = todaysWorkout?.focus || currentSession.mode || 'workout'
      const q = encodeURIComponent(`gym ${focus}`)
      fetch(`https://api.unsplash.com/search/photos?page=1&query=${q}&client_id=${process.env.EXPO_PUBLIC_UNSPLASH_KEY || ''}`)
        .then(r => r.json())
        .then(d => { if (d?.results?.[0]?.urls?.regular) setWorkoutImage(d.results[0].urls.regular) })
        .catch(() => {})
    }
  }, [])

  // ── Elapsed timer ──
  useEffect(() => {
    const timer = setInterval(() => {
      useWorkoutStore.setState((s: any) => {
        if (!s.currentSession) return {}
        return {
          currentSession: {
            ...s.currentSession,
            elapsedSeconds: (s.currentSession.elapsedSeconds || 0) + 1,
          },
        }
      })
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  // ── Rest countdown ──
  useEffect(() => {
    if (!currentSession?.isResting) {
      // Slide up bottom sheet
      Animated.spring(bottomSheetY, { toValue: 0, useNativeDriver: true }).start()
      return
    }
    // Hide bottom sheet during rest
    Animated.spring(bottomSheetY, { toValue: SH, useNativeDriver: true }).start()
    
    const timer = setInterval(() => {
      decrementRest()
    }, 1000)
    return () => clearInterval(timer)
  }, [currentSession?.isResting])

  // Vibrate when rest ends
  useEffect(() => {
    if (currentSession?.isResting && currentSession.restTimeRemaining === 0) {
      Vibration.vibrate([0, 200, 100, 200])
    }
  }, [currentSession?.restTimeRemaining])

  // ── No session guard ──
  if (!currentSession) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <StatusBar barStyle="light-content" backgroundColor="#000000" />
        <Text style={{ color: '#FFFFFF', fontSize: 18, marginBottom: 16 }}>No active workout</Text>
        <Button title="Go Back" onPress={() => router.back()} variant="secondary" />
      </View>
    )
  }

  // ── Derived values ──
  const exercises = currentSession.exercises ?? []
  const exIndex = currentSession.currentExerciseIndex ?? 0
  const currentEx = exercises[exIndex]
  const totalExercises = exercises.length

  const plannedSets = typeof currentEx?.sets === 'number' ? currentEx.sets : (currentEx?.plannedSets ?? 4)
  const currentSetNum = (currentSession.currentSet ?? 0) + 1
  const isLastSet = currentSetNum > plannedSets
  const isLastExercise = exIndex >= totalExercises - 1
  const restTime = currentEx?.restTime ?? currentEx?.restSeconds ?? 60

  const nextExName = exercises[exIndex + 1]?.name 
    ?? exercises[exIndex + 1]?.exerciseName 
    ?? exercises[exIndex + 1]?.exerciseId 
    ?? null

  // Meta row values
  const totalSets = exercises.reduce((acc: number, ex: any) => acc + (ex.sets || ex.plannedSets || 4), 0)
  const totalReps = exercises.reduce((acc: number, ex: any) => acc + (ex.reps || 10), 0)
  const avgReps = Math.round(totalReps / (exercises.length || 1))

  // ── Handlers ──
  const onCompleteSet = () => {
    completeSet(exIndex, { weight, reps, timestamp: Date.now() })
    if (isLastSet) {
      if (isLastExercise) handleFinishWorkout()
      else { nextExercise(); startRest(restTime) }
    } else {
      startRest(restTime)
    }
  }

  const handleFinishWorkout = async () => {
    Animated.spring(bottomSheetY, { toValue: SH, useNativeDriver: true }).start()
    setWorkoutDone(true)
    Animated.spring(celebAnim, { toValue: 1, useNativeDriver: true, tension: 50, friction: 6 }).start()
    Vibration.vibrate([0, 300, 100, 300, 100, 500])
    setSaving(true)
    try {
      const session = useWorkoutStore.getState().currentSession
      await workoutService.logWorkout({
        date: new Date().toISOString(),
        durationMinutes: Math.round((session?.elapsedSeconds ?? 0) / 60),
        exercises: (session?.exercises ?? []).map((ex: any) => ({
          exerciseId: ex.exerciseId ?? ex.id,
          exerciseName: ex.name ?? ex.exerciseName ?? ex.exerciseId,
          completedSets: (ex.completedSets ?? []).length,
          setDetails: ex.completedSets ?? [],
        })),
        totalVolumeKg: session?.totalVolumeKg ?? 0,
        status: 'completed',
      } as any)
    } catch { /* ignore */ }
    setSaving(false)
    endSession()
    setTimeout(() => { try { router.replace('/(tabs)/home' as any) } catch {} }, 2000)
  }

  const handleSkipRest = () => { startRest(0); decrementRest() }

  const restProgress = currentSession.isResting && restTime > 0 
    ? currentSession.restTimeRemaining / restTime 
    : 0

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      {/* ── STICKY ELAPSED TIME ── */}
      <View style={styles.stickyTimer}>
        <Text style={styles.stickyTimerText}>{formatTime(currentSession.elapsedSeconds ?? 0)}</Text>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 300 }} showsVerticalScrollIndicator={false}>
        {/* ── TOP SECTION ── */}
        <ImageBackground 
          source={{ uri: workoutImage || 'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?w=800&q=80' }}
          style={styles.heroImage}
        >
          <LinearGradient colors={['#000000AA', 'transparent']} style={StyleSheet.absoluteFill} />
          
          <TouchableOpacity onPress={() => setShowExitConfirm(true)} style={styles.backBtn}>
            <Ionicons name="close" size={24} color="#FFFFFF" />
          </TouchableOpacity>

          <LinearGradient colors={['transparent', '#000000']} style={styles.heroBottomOverlay} />
          
          <View style={styles.heroContent}>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
              <Badge label={currentSession.mode?.toUpperCase() || 'GYM'} color="orange" />
              <Badge label={todaysWorkout?.difficulty || 'Intermediate'} color="gray" />
            </View>
            <Text style={styles.heroTitle}>{todaysWorkout?.focus || 'Workout Session'}</Text>
          </View>
          
          <TouchableOpacity style={styles.heroPlayBtn}>
            <Ionicons name="pause" size={26} color="#FFFFFF" />
          </TouchableOpacity>
        </ImageBackground>

        {/* ── WORKOUT META ROW ── */}
        <View style={styles.metaRow}>
          <View style={styles.metaPill}>
            <Text style={styles.metaPillText}>⏱ {todaysWorkout?.durationMinutes || 45} MIN</Text>
          </View>
          <View style={styles.metaPill}>
            <Text style={styles.metaPillText}>💪 {todaysWorkout?.focus || 'Full Body'}</Text>
          </View>
          <View style={styles.metaPill}>
            <Text style={styles.metaPillText}>🔥 ~{todaysWorkout?.estimatedCalories || 320} cal</Text>
          </View>
        </View>

        {/* ── EXERCISE LIST ── */}
        <View style={styles.listContainer}>
          <Text style={styles.listHeaderTitle}>List of Exercise</Text>
          <Text style={styles.listHeaderSub}>{totalSets} sets × {avgReps} reps</Text>
          
          {exercises.map((ex: any, idx: number) => {
            const isDone = idx < exIndex
            const isCurr = idx === exIndex
            const exName = ex.name ?? ex.exerciseName ?? ex.exerciseId ?? `Exercise ${idx + 1}`
            const planned = ex.sets ?? ex.plannedSets ?? 4
            const rps = ex.reps ?? 10
            
            return (
              <View key={idx} style={styles.exRow}>
                <View style={styles.exThumb}>
                  <Text style={{ fontSize: 24 }}>🏋️</Text>
                  {isDone && (
                    <View style={styles.exThumbCheck}>
                      <Ionicons name="checkmark" size={12} color="#FFFFFF" />
                    </View>
                  )}
                </View>
                <View style={styles.exMid}>
                  <Text style={styles.exName}>{exName}</Text>
                  <Text style={styles.exSub}>{planned} sets × {rps} reps</Text>
                </View>
                <View style={styles.exRight}>
                  {isDone ? (
                    <Ionicons name="checkmark-circle" size={24} color="#34C759" />
                  ) : isCurr ? (
                    <View style={styles.currIndicator} />
                  ) : null}
                </View>
              </View>
            )
          })}
        </View>
      </ScrollView>

      {/* ── CURRENT EXERCISE SECTION (Bottom Sheet) ── */}
      <Animated.View style={[styles.bottomSheet, { transform: [{ translateY: bottomSheetY }] }]}>
        <Text style={styles.bsTitle}>{currentEx?.name ?? currentEx?.exerciseName ?? currentEx?.exerciseId ?? 'Exercise'}</Text>
        <View style={styles.bsSetBadge}>
          <Text style={styles.bsSetBadgeText}>Set {Math.min(currentSetNum, plannedSets)} of {plannedSets}</Text>
        </View>

        <View style={styles.bsRow}>
          {/* Weight Stepper */}
          <View style={styles.bsStepperBlock}>
            <View style={styles.bsStepperRow}>
              <TouchableOpacity style={styles.bsStepBtn} onPress={() => setWeight(w => Math.max(0, w - 2.5))}><Text style={styles.bsStepBtnText}>-</Text></TouchableOpacity>
              <View style={styles.bsStepValBox}>
                <Text style={styles.bsStepValNum}>{weight}</Text>
                <Text style={styles.bsStepValLbl}>kg</Text>
              </View>
              <TouchableOpacity style={styles.bsStepBtn} onPress={() => setWeight(w => w + 2.5)}><Text style={styles.bsStepBtnText}>+</Text></TouchableOpacity>
            </View>
          </View>
          
          {/* Reps Stepper */}
          <View style={styles.bsStepperBlock}>
            <View style={styles.bsStepperRow}>
              <TouchableOpacity style={styles.bsStepBtn} onPress={() => setReps(r => Math.max(1, r - 1))}><Text style={styles.bsStepBtnText}>-</Text></TouchableOpacity>
              <View style={styles.bsStepValBox}>
                <Text style={styles.bsStepValNum}>{reps}</Text>
                <Text style={styles.bsStepValLbl}>reps</Text>
              </View>
              <TouchableOpacity style={styles.bsStepBtn} onPress={() => setReps(r => r + 1)}><Text style={styles.bsStepBtnText}>+</Text></TouchableOpacity>
            </View>
          </View>
        </View>

        <Text style={styles.bsPrevBest}>Personal best: 65kg × 10</Text>

        <TouchableOpacity style={styles.bsCompleteBtn} onPress={onCompleteSet}>
          <LinearGradient colors={['#FF6B00', '#FF8C33']} style={[StyleSheet.absoluteFill, { borderRadius: 14 }]} />
          <Text style={styles.bsCompleteBtnText}>Complete Set ✓</Text>
        </TouchableOpacity>
      </Animated.View>

      {/* ── REST TIMER OVERLAY ── */}
      {currentSession.isResting && (
        <View style={styles.restOverlay}>
          <Text style={styles.restTitle}>REST</Text>
          
          <View style={styles.svgWrapper}>
            <Svg width={240} height={240} viewBox="0 0 240 240">
              {/* Background circle */}
              <Circle
                cx="120" cy="120" r={CIRCLE_RADIUS}
                stroke="#1C1C1E" strokeWidth="8" fill="transparent"
              />
              {/* Progress circle */}
              <Circle
                cx="120" cy="120" r={CIRCLE_RADIUS}
                stroke={currentSession.restTimeRemaining <= 5 ? '#FF3B30' : '#FF6B00'}
                strokeWidth="8"
                fill="transparent"
                strokeDasharray={CIRCLE_CIRCUMFERENCE}
                strokeDashoffset={CIRCLE_CIRCUMFERENCE * (1 - restProgress)}
                strokeLinecap="round"
                rotation="-90" origin="120, 120"
              />
            </Svg>
            <View style={styles.restTimeContent}>
              <Text style={[styles.restTimeNum, currentSession.restTimeRemaining <= 5 && { color: '#FF3B30' }]}>
                {currentSession.restTimeRemaining}
              </Text>
            </View>
          </View>

          {nextExName && (
            <View style={styles.restNextBox}>
              <Text style={styles.restNextLbl}>Next: {nextExName}</Text>
              <View style={styles.restNextThumb}><Text>🏋️</Text></View>
            </View>
          )}

          <Button title="Skip Rest" onPress={handleSkipRest} variant="ghost" />
        </View>
      )}

      {/* ── EXIT CONFIRM MODAL ── */}
      <Modal visible={showExitConfirm} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Exit workout?</Text>
            <Text style={styles.modalSub}>Your progress will not be saved.</Text>
            <View style={styles.modalBtns}>
              <TouchableOpacity onPress={() => setShowExitConfirm(false)} style={styles.modalCancelBtn}>
                <Text style={{ color: '#FFFFFF', fontWeight: '600' }}>Keep Going</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => { endSession(); router.back() }} style={styles.modalExitBtn}>
                <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>Exit</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ── WORKOUT COMPLETE OVERLAY ── */}
      {workoutDone && (
        <Animated.View style={[styles.celebrationOverlay, { opacity: celebAnim }]}>
          <Text style={{ fontSize: 72 }}>🎉</Text>
          <Text style={styles.celebTitle}>Workout Complete!</Text>
          <Text style={styles.celebSub}>{formatTime(currentSession.elapsedSeconds ?? 0)} · {totalExercises} exercises</Text>
          {saving && <Text style={{ color: '#8E8E93', marginTop: 12 }}>Saving session...</Text>}
        </Animated.View>
      )}
    </View>
  )
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000000' },

  stickyTimer: {
    position: 'absolute', top: 50, left: 0, right: 0, zIndex: 10,
    alignItems: 'center', pointerEvents: 'none'
  },
  stickyTimerText: { fontFamily: 'Poppins_600SemiBold', fontSize: 16, color: '#FF6B00', letterSpacing: 1 },

  // Top Section
  heroImage: { width: SW, height: SH * 0.42 },
  backBtn: {
    position: 'absolute', top: 50, left: 20, zIndex: 10,
    width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center', justifyContent: 'center'
  },
  heroBottomOverlay: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 160 },
  heroContent: { position: 'absolute', bottom: 20, left: 20, right: 80 },
  heroTitle: { fontFamily: 'Poppins_800ExtraBold', fontSize: 26, color: '#FFFFFF' },
  heroPlayBtn: {
    position: 'absolute', bottom: 20, right: 20,
    width: 52, height: 52, borderRadius: 26, backgroundColor: '#FF6B00',
    alignItems: 'center', justifyContent: 'center'
  },

  // Meta Row
  metaRow: { flexDirection: 'row', paddingHorizontal: 20, paddingVertical: 16, gap: 12 },
  metaPill: { backgroundColor: '#1C1C1E', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 8 },
  metaPillText: { fontFamily: 'Poppins_600SemiBold', fontSize: 12, color: '#FF6B00' },

  // Exercise List
  listContainer: { paddingHorizontal: 20, paddingTop: 10 },
  listHeaderTitle: { fontFamily: 'Poppins_700Bold', fontSize: 20, color: '#FFFFFF', marginBottom: 2 },
  listHeaderSub: { fontFamily: 'Poppins_400Regular', fontSize: 13, color: '#8E8E93', marginBottom: 16 },
  
  exRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 16, borderBottomWidth: 0.5, borderBottomColor: '#1C1C1E' },
  exThumb: { width: 56, height: 56, borderRadius: 12, backgroundColor: '#1C1C1E', alignItems: 'center', justifyContent: 'center' },
  exThumbCheck: {
    position: 'absolute', top: -4, right: -4, width: 20, height: 20, borderRadius: 10, 
    backgroundColor: '#FF6B00', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#000000'
  },
  exMid: { flex: 1, paddingHorizontal: 12 },
  exName: { fontFamily: 'Poppins_600SemiBold', fontSize: 15, color: '#FFFFFF', marginBottom: 2 },
  exSub: { fontFamily: 'Poppins_400Regular', fontSize: 13, color: '#8E8E93' },
  exRight: { width: 32, alignItems: 'center' },
  currIndicator: { width: 12, height: 12, borderRadius: 6, backgroundColor: '#FF6B00' },

  // Bottom Sheet
  bottomSheet: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: '#1C1C1E', borderTopLeftRadius: 28, borderTopRightRadius: 28,
    padding: 24, paddingBottom: 40,
    shadowColor: '#000', shadowOffset: { width: 0, height: -10 }, shadowOpacity: 0.3, shadowRadius: 20, elevation: 20
  },
  bsTitle: { fontFamily: 'Poppins_700Bold', fontSize: 22, color: '#FFFFFF', marginBottom: 8 },
  bsSetBadge: { alignSelf: 'flex-start', backgroundColor: '#FF6B0020', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, marginBottom: 20 },
  bsSetBadgeText: { fontFamily: 'Poppins_600SemiBold', fontSize: 12, color: '#FF6B00' },
  
  bsRow: { flexDirection: 'row', gap: 16, marginBottom: 12 },
  bsStepperBlock: { flex: 1 },
  bsStepperRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  bsStepBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#2C2C2E', alignItems: 'center', justifyContent: 'center' },
  bsStepBtnText: { fontFamily: 'Poppins_600SemiBold', fontSize: 24, color: '#FFFFFF' },
  bsStepValBox: { alignItems: 'center' },
  bsStepValNum: { fontFamily: 'Poppins_800ExtraBold', fontSize: 32, color: '#FFFFFF', lineHeight: 36 },
  bsStepValLbl: { fontFamily: 'Poppins_500Medium', fontSize: 13, color: '#8E8E93' },
  
  bsPrevBest: { fontFamily: 'Poppins_400Regular', fontSize: 12, color: '#8E8E93', textAlign: 'center', marginBottom: 20 },
  bsCompleteBtn: { height: 56, borderRadius: 14, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  bsCompleteBtnText: { fontFamily: 'Poppins_700Bold', fontSize: 16, color: '#FFFFFF' },

  // Rest Overlay
  restOverlay: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 100,
    backgroundColor: 'rgba(0,0,0,0.95)', alignItems: 'center', justifyContent: 'center'
  },
  restTitle: { fontFamily: 'Poppins_600SemiBold', fontSize: 14, color: '#FF6B00', letterSpacing: 2, marginBottom: 40 },
  svgWrapper: { alignItems: 'center', justifyContent: 'center' },
  restTimeContent: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  restTimeNum: { fontFamily: 'Poppins_900Black', fontSize: 72, color: '#FFFFFF' },
  
  restNextBox: { flexDirection: 'row', alignItems: 'center', marginTop: 40, marginBottom: 20, backgroundColor: '#1C1C1E', padding: 12, borderRadius: 16 },
  restNextLbl: { fontFamily: 'Poppins_600SemiBold', fontSize: 14, color: '#FFFFFF', marginRight: 12 },
  restNextThumb: { width: 40, height: 40, borderRadius: 8, backgroundColor: '#2C2C2E', alignItems: 'center', justifyContent: 'center' },

  // Celebration
  celebrationOverlay: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 200,
    backgroundColor: '#000000EE', alignItems: 'center', justifyContent: 'center'
  },
  celebTitle: { fontFamily: 'Poppins_800ExtraBold', fontSize: 32, color: '#FFFFFF', marginTop: 24 },
  celebSub: { fontFamily: 'Poppins_500Medium', fontSize: 16, color: '#8E8E93', marginTop: 8 },

  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'center', alignItems: 'center' },
  modalCard: { backgroundColor: '#1C1C1E', borderRadius: 20, padding: 24, width: '85%' },
  modalTitle: { fontFamily: 'Poppins_700Bold', fontSize: 20, color: '#FFFFFF' },
  modalSub: { fontFamily: 'Poppins_400Regular', fontSize: 14, color: '#8E8E93', marginTop: 8 },
  modalBtns: { flexDirection: 'row', gap: 12, marginTop: 24 },
  modalCancelBtn: { flex: 1, padding: 14, borderRadius: 12, backgroundColor: '#2C2C2E', alignItems: 'center' },
  modalExitBtn: { flex: 1, padding: 14, borderRadius: 12, backgroundColor: '#FF3B30', alignItems: 'center' },
})
