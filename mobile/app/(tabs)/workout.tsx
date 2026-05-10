import React, { useCallback, useEffect, useState } from 'react'
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  StatusBar, Dimensions, Modal, ImageBackground, Alert
} from 'react-native'
import { useRouter } from 'expo-router'
import { LinearGradient } from 'expo-linear-gradient'
import { Ionicons } from '@expo/vector-icons'
import { SafeAreaView } from 'react-native-safe-area-context'
import * as Haptics from 'expo-haptics'
import colors from '../../src/theme/colors'
import { typography } from '../../src/theme/typography'
import SkeletonLoader from '../../src/components/common/SkeletonLoader'
import { useAuthStore } from '../../src/store/authStore'
import { useWorkoutStore } from '../../src/store/workoutStore'
import workoutService from '../../src/services/workoutService'
import Button from '../../src/components/ui/Button'
import Badge from '../../src/components/ui/Badge'
import SectionHeader from '../../src/components/ui/SectionHeader'

// ─── Constants & Helpers ────────────────────────────────────────────────────────
const { width: SW } = Dimensions.get('window')

type Mode = 'gym' | 'home' | 'yoga' | 'zumba'

const MODE_META: Record<Mode, { icon: string; label: string; color: string }> = {
  gym:   { icon: '🏋️', label: 'Gym',   color: '#FF6B00' },
  home:  { icon: '🏠', label: 'Home',  color: '#54A0FF' },
  yoga:  { icon: '🧘', label: 'Yoga',  color: '#4CAF82' },
  zumba: { icon: '💃', label: 'Zumba', color: '#FF9F43' },
}

const DAY_ABBR = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

function todayIndex(): number {
  return new Date().getDay() === 0 ? 6 : new Date().getDay() - 1
}

// ─── Main Component ─────────────────────────────────────────────────────────────
export default function WorkoutTab() {
  const router = useRouter()
  const { user } = useAuthStore()

  const primaryMode: Mode = (user?.workoutMode && user.workoutMode !== 'both' ? user.workoutMode : 'gym') as Mode
  const additionalModes: Mode[] = user?.additionalModes ?? []
  const availableModes: Mode[] = Array.from(new Set([primaryMode, ...additionalModes]))

  const activePlan = useWorkoutStore((s: any) => s.activePlan)
  const todaysWorkout = useWorkoutStore((s: any) => s.todaysWorkout)
  const workoutHistory = useWorkoutStore((s: any) => s.workoutHistory)
  const setActivePlan = useWorkoutStore((s: any) => s.setActivePlan)
  const setTodaysWorkout = useWorkoutStore((s: any) => s.setTodaysWorkout)
  const setHistory = useWorkoutStore((s: any) => s.setHistory)
  const startSession = useWorkoutStore((s: any) => s.startSession)

  const [activeMode, setActiveMode] = useState<Mode>(primaryMode)
  const [loading, setLoading] = useState(true)
  const [modalVisible, setModalVisible] = useState(false)
  const [generating, setGenerating] = useState(false)
  
  const [workoutImage, setWorkoutImage] = useState<string | null>(null)

  useEffect(() => {
    if (user?.workoutMode && user.workoutMode !== 'both') {
      setActiveMode(user.workoutMode as Mode)
    }
  }, [user?.workoutMode])

  const fetchData = useCallback(async () => {
    setLoading(true)
    const currentUserMode = useAuthStore.getState().user?.workoutMode
    const [plan, today, history] = await Promise.allSettled([
      workoutService.getActivePlan(),
      workoutService.getTodaysWorkout(),
      workoutService.getHistory(1, 5),
    ])
    if (plan.status === 'fulfilled') {
      const p = plan.value as any
      const nextPlan = p?.plan ?? p?.data?.plan ?? p
      setActivePlan(nextPlan ? { ...nextPlan, workoutMode: nextPlan.workoutMode ?? currentUserMode ?? 'gym' } : nextPlan)
    }
    if (today.status === 'fulfilled') {
      const t = today.value as any
      setTodaysWorkout(t?.workout ?? t?.data?.workout ?? t)
    }
    if (history.status === 'fulfilled') {
      const h = history.value as any
      setHistory(h?.logs ?? h?.data?.logs ?? h?.data ?? [])
    }
    setLoading(false)
  }, [])

  useEffect(() => { fetchData() }, [])

  useEffect(() => {
    if (todaysWorkout && !todaysWorkout.isRestDay) {
      const focus = todaysWorkout.focus || activeMode
      const q = encodeURIComponent(`${activeMode} ${focus} workout`)
      fetch(`https://api.unsplash.com/search/photos?page=1&query=${q}&client_id=${process.env.EXPO_PUBLIC_UNSPLASH_KEY || ''}`)
        .then(r => r.json())
        .then(d => { if (d?.results?.[0]?.urls?.regular) setWorkoutImage(d.results[0].urls.regular) })
        .catch(() => {})
    }
  }, [todaysWorkout, activeMode])

  const planForMode = activePlan?.workoutMode === activeMode ? activePlan : null
  const workoutForMode = planForMode ? todaysWorkout : null
  const weeklySplit: any[] = planForMode?.weeklySplit ?? []

  const handleGenerate = async () => {
    setGenerating(true)
    try {
      const res = await workoutService.generatePlan() as any
      if (res?.data || res?.weeklySplit) {
        const plan = res.data || res
        setActivePlan({ ...plan, workoutMode: activeMode })
        Alert.alert('Success', 'Plan generated! 💪')
        fetchData() // Refresh everything
      } else {
        throw new Error('Invalid plan returned from server')
      }
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Could not generate plan.')
    } finally {
      setGenerating(false)
    }
  }

  const handleStart = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
    const exercises = workoutForMode?.exercises ?? []
    startSession({ exercises, mode: activeMode })
    router.push('/workout/active' as any)
  }

  const todayIdx = todayIndex()
  const mMeta = MODE_META[activeMode]
  
  if (loading) {
    return (
      <View style={[styles.container, { padding: 20 }]}>
        <SkeletonLoader width="100%" height={240} borderRadius={20} style={{ marginBottom: 24, marginTop: 40 }} />
        <SkeletonLoader width={150} height={20} borderRadius={6} style={{ marginBottom: 16 }} />
        <View style={{ flexDirection: 'row', gap: 12, marginBottom: 30 }}>
          <SkeletonLoader width={160} height={200} borderRadius={20} />
          <SkeletonLoader width={160} height={200} borderRadius={20} />
        </View>
      </View>
    )
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="light-content" />
      
      {/* ─── HEADER ─── */}
      <View style={styles.header}>
        <Text style={styles.pageTitle}>Train</Text>
        <TouchableOpacity style={styles.modeDropdown} onPress={() => setModalVisible(true)}>
          <Text style={styles.modeDropdownText}>[{mMeta.icon} {mMeta.label} ▾]</Text>
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
        
        {/* ─── TODAY'S WORKOUT CARD ─── */}
        {!planForMode ? (
          <View style={styles.emptyCard}>
            <Text style={{ fontSize: 48, marginBottom: 16 }}>{mMeta.icon}</Text>
            <Text style={[typography.h3, { marginBottom: 8, color: '#fff' }]}>No {mMeta.label} Plan</Text>
            <Text style={[typography.body, { marginBottom: 20, textAlign: 'center', color: '#8E8E93' }]}>
              Generate a personalized {mMeta.label} plan to start your journey.
            </Text>
            <Button 
              title={generating ? "Generating..." : "Generate My Plan"} 
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
                handleGenerate()
              }} 
              disabled={generating}
            />
          </View>
        ) : workoutForMode?.isRestDay ? (
          <View style={styles.restCard}>
             <Text style={{ fontSize: 48, marginBottom: 16 }}>😴</Text>
             <Text style={[typography.h2, { color: '#fff', marginBottom: 8 }]}>Rest Day</Text>
             <Text style={[typography.body, { color: '#8E8E93', textAlign: 'center' }]}>
               Recovery is part of progress. Take it easy today!
             </Text>
          </View>
        ) : (
          <TouchableOpacity activeOpacity={0.9} onPress={handleStart} style={styles.todayCardContainer}>
            <ImageBackground 
              source={{ uri: workoutImage || 'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?auto=format&fit=crop&w=800&q=80' }} 
              style={styles.todayCard}
              imageStyle={{ borderRadius: 24 }}
            >
              <LinearGradient colors={['transparent', '#000000']} locations={[0.2, 0.9]} style={styles.todayGradient} />
              
              <View style={styles.todayCardTop}>
                <Badge label={`${mMeta.label} Plan`} color={activeMode === 'yoga' ? 'green' : activeMode === 'home' ? 'blue' : 'orange'} />
                <Badge label={workoutForMode?.difficulty || 'Intermediate'} color="gray" />
              </View>

              <View style={styles.playBtnLarge}>
                <Ionicons name="play" size={28} color="#000000" style={{ marginLeft: 4 }} />
              </View>

              <View style={styles.todayCardBottom}>
                <Text style={styles.todayFocus}>{workoutForMode?.focus || 'Full Body'}</Text>
                <View style={styles.todayStats}>
                  <Text style={styles.statItem}>📌 {workoutForMode?.exercises?.length || 0} exercises</Text>
                  <Text style={styles.statItem}>⏱ {workoutForMode?.durationMinutes || workoutForMode?.duration || 45} min</Text>
                  <Text style={styles.statItem}>🔥 {workoutForMode?.estimatedCalories || 300} cal</Text>
                </View>
              </View>
            </ImageBackground>
          </TouchableOpacity>
        )}

        {/* ─── WEEKLY PLAN ─── */}
        {weeklySplit.length > 0 && (
          <View style={{ paddingHorizontal: 20 }}>
            <SectionHeader title="Your Week" onSeeAll={() => {}} />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20, paddingHorizontal: 20 }}>
              {weeklySplit.map((day: any, i: number) => {
                const isToday = i === todayIdx
                const isRest = day.isRestDay
                const exercises = day.exercises || []
                
                // compute date number
                const dateNum = new Date()
                dateNum.setDate(dateNum.getDate() - todayIdx + i)
                
                return (
                  <View key={i} style={[styles.dayCard, isToday && styles.dayCardToday]}>
                    <View style={styles.dayCardHeader}>
                      <Text style={styles.dayNameText}>{DAY_ABBR[i]} {dateNum.getDate()}</Text>
                      <View style={[styles.dayModeBadge, { backgroundColor: mMeta.color + '30' }]}>
                        <Text style={[styles.dayModeText, { color: mMeta.color }]}>{mMeta.label}</Text>
                      </View>
                    </View>
                    
                    <Text style={styles.dayFocusText} numberOfLines={1}>{isRest ? 'Rest' : (day.focus || 'Session')}</Text>

                    <View style={styles.dayCardBody}>
                      {isRest ? (
                        <View style={{ alignItems: 'center', marginTop: 12 }}>
                          <Text style={{ fontSize: 32 }}>😴</Text>
                          <Text style={{ color: '#8E8E93', fontSize: 13, marginTop: 8, fontFamily: 'Poppins_500Medium' }}>Rest Day</Text>
                        </View>
                      ) : (
                        <View style={{ marginTop: 12 }}>
                          <Text style={styles.dayDetailText}>📌 {exercises.length} exercises</Text>
                          <Text style={styles.dayDetailText}>⏱ {day.totalDuration || 45} min</Text>
                          
                          <View style={styles.dayDots}>
                            {[0, 1, 2].map((_, idx) => (
                               <View key={idx} style={[styles.dot, { backgroundColor: idx < Math.min(exercises.length, 3) ? mMeta.color : '#38383A' }]} />
                            ))}
                          </View>
                        </View>
                      )}
                    </View>
                    
                    {isToday && !isRest && (
                      <TouchableOpacity style={styles.dayStartBtn} onPress={handleStart}>
                        <Text style={styles.dayStartBtnText}>Start →</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                )
              })}
            </ScrollView>
          </View>
        )}

        {/* ─── RECENT SESSIONS ─── */}
        <View style={{ paddingHorizontal: 20 }}>
          <SectionHeader title="Recent Sessions" onSeeAll={() => {}} />
          
          <View style={{ paddingBottom: 16 }}>
            {workoutHistory && workoutHistory.length > 0 ? (
              workoutHistory.slice(0, 3).map((log: any, i: number) => {
                const logDate = log.startTime || log.date ? new Date(log.startTime || log.date) : new Date()
                const dateD = logDate.getDate()
                const dateM = logDate.toLocaleDateString('en-US', { month: 'short' })
                const exCount = log.exercises?.length || 0
                
                return (
                  <View key={i} style={styles.historyCard}>
                    <View style={styles.historyDateCol}>
                      <Text style={styles.historyDateNum}>{dateD}</Text>
                      <Text style={styles.historyDateMonth}>{dateM}</Text>
                    </View>
                    <View style={styles.historyDivider} />
                    <View style={styles.historyMid}>
                      <Text style={styles.historyFocus} numberOfLines={1}>{log.focus || log.planType || 'Workout'}</Text>
                      <Text style={styles.historyMeta}>⏱ {log.durationMinutes || log.elapsedSeconds ? Math.floor((log.elapsedSeconds||0)/60) : 45}m  •  {exCount} exercises</Text>
                    </View>
                    <View style={styles.historyRight}>
                      <View style={styles.scoreBadge}>
                        <Text style={styles.scoreText}>87</Text>
                      </View>
                      <Text style={styles.statusText}>{log.status === 'skipped' ? '⚠️' : '✓'}</Text>
                    </View>
                  </View>
                )
              })
            ) : (
              <View style={styles.noHistoryWrap}>
                <Text style={styles.noHistoryText}>Complete your first workout to see history</Text>
              </View>
            )}
          </View>
        </View>

      </ScrollView>

      {/* ─── MODE DROPDOWN MODAL ─── */}
      <Modal visible={modalVisible} transparent animationType="fade">
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setModalVisible(false)}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Switch Training Mode</Text>
            {availableModes.map(m => {
              const mm = MODE_META[m]
              const isCurr = m === activeMode
              return (
                <TouchableOpacity 
                  key={m} 
                  style={[styles.modalOption, isCurr && { backgroundColor: '#3A3A3C' }]}
                  onPress={() => {
                    Haptics.selectionAsync()
                    setActiveMode(m)
                    setModalVisible(false)
                  }}
                >
                  <Text style={styles.modalOptionIcon}>{mm.icon}</Text>
                  <Text style={styles.modalOptionLabel}>{mm.label}</Text>
                  {isCurr && (
                    <View style={styles.activeBadge}>
                      <Text style={styles.activeBadgeText}>Active</Text>
                    </View>
                  )}
                </TouchableOpacity>
              )
            })}
          </View>
        </TouchableOpacity>
      </Modal>

    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000000' },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingTop: 60, paddingBottom: 20
  },
  pageTitle: { fontFamily: 'Poppins_700Bold', fontSize: 32, color: '#FFFFFF' },
  modeDropdown: {
    backgroundColor: '#1C1C1E',
    borderWidth: 1,
    borderColor: '#FF6B00',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20
  },
  modeDropdownText: { fontFamily: 'Poppins_600SemiBold', fontSize: 13, color: '#FF6B00' },
  
  // Empty / Rest
  emptyCard: {
    backgroundColor: '#1C1C1E', borderRadius: 24, padding: 32,
    marginHorizontal: 20, marginTop: 20, alignItems: 'center',
    borderWidth: 1, borderColor: '#38383A', borderStyle: 'dashed'
  },
  restCard: {
    backgroundColor: '#1C1C1E', borderRadius: 24, padding: 40,
    marginHorizontal: 20, marginTop: 20, alignItems: 'center',
  },

  // Today Card
  todayCardContainer: { marginHorizontal: 20, marginTop: 10 },
  todayCard: { height: 240, width: '100%', borderRadius: 24, overflow: 'hidden' },
  todayGradient: { position: 'absolute', bottom: 0, left: 0, right: 0, height: '70%' },
  todayCardTop: { flexDirection: 'row', justifyContent: 'space-between', padding: 16 },
  playBtnLarge: {
    position: 'absolute', right: 20, bottom: 90,
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: '#FF6B00',
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#FF6B00', shadowOpacity: 0.5, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }
  },
  todayCardBottom: { position: 'absolute', bottom: 20, left: 20, right: 20 },
  todayFocus: { fontFamily: 'Poppins_800ExtraBold', fontSize: 28, color: '#FFFFFF', marginBottom: 8 },
  todayStats: { flexDirection: 'row', gap: 16 },
  statItem: { fontFamily: 'Poppins_600SemiBold', fontSize: 13, color: '#EBEBF5' },

  // Weekly Cards
  dayCard: {
    width: 160, height: 200, backgroundColor: '#1C1C1E', borderRadius: 20,
    padding: 16, marginRight: 12
  },
  dayCardToday: { borderWidth: 2, borderColor: '#FF6B00', backgroundColor: '#2C2C2E', transform: [{scale: 1.02}] },
  dayCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  dayNameText: { fontFamily: 'Poppins_700Bold', fontSize: 14, color: '#FFFFFF' },
  dayModeBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 8 },
  dayModeText: { fontFamily: 'Poppins_700Bold', fontSize: 10 },
  dayFocusText: { fontFamily: 'Poppins_600SemiBold', fontSize: 16, color: '#FFFFFF', marginBottom: 12 },
  dayCardBody: { flex: 1 },
  dayDetailText: { fontFamily: 'Poppins_500Medium', fontSize: 12, color: '#8E8E93', marginBottom: 4 },
  dayDots: { flexDirection: 'row', gap: 4, marginTop: 8 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  dayStartBtn: {
    backgroundColor: '#FF6B00', paddingVertical: 10, borderRadius: 12, alignItems: 'center', marginTop: 10
  },
  dayStartBtnText: { fontFamily: 'Poppins_700Bold', fontSize: 13, color: '#FFFFFF' },

  // History Card
  historyCard: {
    flexDirection: 'row', backgroundColor: '#1C1C1E', borderRadius: 16, padding: 16, marginBottom: 12, alignItems: 'center'
  },
  historyDateCol: { width: 45, alignItems: 'center' },
  historyDateNum: { fontFamily: 'Poppins_800ExtraBold', fontSize: 28, color: '#FFFFFF', lineHeight: 32 },
  historyDateMonth: { fontFamily: 'Poppins_600SemiBold', fontSize: 12, color: '#8E8E93' },
  historyDivider: { width: 2, height: 40, backgroundColor: '#FF6B00', marginHorizontal: 16, borderRadius: 1 },
  historyMid: { flex: 1 },
  historyFocus: { fontFamily: 'Poppins_700Bold', fontSize: 16, color: '#FFFFFF', marginBottom: 4 },
  historyMeta: { fontFamily: 'Poppins_500Medium', fontSize: 12, color: '#8E8E93' },
  historyRight: { alignItems: 'center', gap: 4 },
  scoreBadge: { width: 36, height: 36, borderRadius: 18, borderWidth: 2, borderColor: '#FF6B00', alignItems: 'center', justifyContent: 'center' },
  scoreText: { fontFamily: 'Poppins_700Bold', fontSize: 14, color: '#FF6B00' },
  statusText: { fontSize: 12, color: '#8E8E93' },
  noHistoryWrap: { backgroundColor: '#1C1C1E', borderRadius: 16, padding: 24, alignItems: 'center' },
  noHistoryText: { fontFamily: 'Poppins_500Medium', fontSize: 14, color: '#8E8E93' },

  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#1C1C1E', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 40 },
  modalTitle: { fontFamily: 'Poppins_700Bold', fontSize: 20, color: '#FFFFFF', marginBottom: 20 },
  modalOption: { flexDirection: 'row', alignItems: 'center', padding: 16, borderRadius: 16, marginBottom: 8 },
  modalOptionIcon: { fontSize: 24, marginRight: 16 },
  modalOptionLabel: { flex: 1, fontFamily: 'Poppins_600SemiBold', fontSize: 16, color: '#FFFFFF' },
  activeBadge: { backgroundColor: '#FF6B00', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  activeBadgeText: { fontFamily: 'Poppins_700Bold', fontSize: 11, color: '#FFFFFF' }
})
