import React, { useEffect, useState, useCallback } from 'react'
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  Modal, TextInput, ActivityIndicator, Dimensions, Platform,
  KeyboardAvoidingView
} from 'react-native'
import { LineChart } from 'react-native-chart-kit'
import Svg, { Circle } from 'react-native-svg'
import { useRouter } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { SafeAreaView } from 'react-native-safe-area-context'
import * as Haptics from 'expo-haptics'
import Toast from 'react-native-toast-message'
import { useProgressStore, useAuthStore } from '../../src/store'
import progressService from '../../src/services/progressService'
import EmptyState from '../../src/components/ui/EmptyState'
import SkeletonLoader from '../../src/components/common/SkeletonLoader'

const SCREEN_W = Dimensions.get('window').width

// ─── Types ────────────────────────────────────────────────────────────────────

type Period = '7d' | '30d' | '90d' | 'all'
type Tab = 'body' | 'strength' | 'predictions'

interface WeightEntry { weight: number; date: string }
interface Measurement { chest?: number; waist?: number; hips?: number; arms?: number; thighs?: number; date?: string }
interface PR { exerciseId?: string; exerciseName: string; maxWeightKg: number; maxReps: number; date: string; isCurrentPR?: boolean }

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatShortDate(iso: string): string {
  const d = new Date(iso)
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
}

function daysSince(iso: string): number {
  return Math.floor((Date.now() - new Date(iso).getTime()) / 86400000)
}

function confidenceColor(pct: number): string {
  if (pct >= 70) return '#4CAF82'
  if (pct >= 50) return '#FF9F43'
  return '#FF6B6B'
}

// ─── Toast Removed (Using global Toast) ───────────────────────────────────────

// ─── Chart config ─────────────────────────────────────────────────────────────

const CHART_CFG = {
  backgroundColor: '#000000',
  backgroundGradientFrom: '#000000',
  backgroundGradientTo: '#000000',
  decimalPlaces: 1,
  color: (opacity = 1) => `rgba(255,107,0,${opacity})`,
  labelColor: () => '#48484A',
  fillShadowGradientFrom: '#FF6B00',
  fillShadowGradientFromOpacity: 0.4,
  fillShadowGradientTo: 'transparent',
  fillShadowGradientToOpacity: 0.0,
  strokeWidth: 3,
  propsForBackgroundLines: { strokeWidth: 0 },
}

// ─── Ring Chart Component ──────────────────────────────────────────────────────

const RingChart = ({ value, unit, label, color, progress }: any) => {
  const radius = 30
  const strokeWidth = 6
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference - (Math.min(100, Math.max(0, progress)) / 100) * circumference

  return (
    <View style={ringSt.container}>
      <View style={ringSt.circleWrap}>
        <Svg width={70} height={70} viewBox="0 0 70 70" style={{ position: 'absolute' }}>
          <Circle cx="35" cy="35" r={radius} stroke={color + '33'} strokeWidth={strokeWidth} fill="transparent" />
          <Circle 
            cx="35" cy="35" r={radius} 
            stroke={color} strokeWidth={strokeWidth} fill="transparent"
            strokeDasharray={circumference} 
            strokeDashoffset={strokeDashoffset} 
            strokeLinecap="round" 
            transform="rotate(-90 35 35)" 
          />
        </Svg>
        <Text style={ringSt.value}>
          {value}<Text style={ringSt.unit}>{unit}</Text>
        </Text>
      </View>
      <Text style={ringSt.label}>{label}</Text>
    </View>
  )
}

const ringSt = StyleSheet.create({
  container: { alignItems: 'center', flex: 1 },
  circleWrap: { position: 'relative', width: 70, height: 70, alignItems: 'center', justifyContent: 'center' },
  value: { fontFamily: 'Poppins_800ExtraBold', fontSize: 16, color: '#FFFFFF' },
  unit: { fontSize: 10, fontFamily: 'Poppins_500Medium', color: '#8E8E93' },
  label: { fontFamily: 'Poppins_600SemiBold', fontSize: 12, color: '#8E8E93', marginTop: 8 }
})

// ─── Log Weight Sheet ─────────────────────────────────────────────────────────

function LogWeightSheet({
  visible, onClose, onSaved,
}: { visible: boolean; onClose: () => void; onSaved: (w: number) => void }) {
  const [val, setVal]     = useState('')
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)
  const [err, setErr]     = useState('')

  const reset = () => { setVal(''); setNotes(''); setErr('') }

  const save = async () => {
    const w = parseFloat(val)
    if (!w || w < 20 || w > 300) { setErr('Enter a weight between 20–300 kg'); return }
    setSaving(true)
    try {
      await progressService.logWeight(w, notes || undefined)
      onSaved(w)
      reset()
      onClose()
    } catch { setErr('Failed to save. Try again.') }
    finally { setSaving(false) }
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <View style={sheet.overlay}>
          <View style={sheet.box}>
            <View style={sheet.handle} />
            <Text style={sheet.title}>Log Weight</Text>
            {!!err && <Text style={sheet.err}>{err}</Text>}
            <TextInput
              style={sheet.input}
              placeholder="Weight (kg)"
              placeholderTextColor="#8E8E93"
              value={val}
              onChangeText={setVal}
              keyboardType="decimal-pad"
              autoFocus
            />
            <TextInput
              style={[sheet.input, { marginTop: 8 }]}
              placeholder="Notes (optional)"
              placeholderTextColor="#8E8E93"
              value={notes}
              onChangeText={setNotes}
            />
            <View style={sheet.btnRow}>
              <TouchableOpacity style={sheet.cancelBtn} onPress={() => { reset(); onClose() }}>
                <Text style={sheet.cancelTxt}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={sheet.saveBtn} onPress={save} disabled={saving}>
                {saving ? <ActivityIndicator color="#fff" /> : <Text style={sheet.saveTxt}>Log Weight</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  )
}

// ─── Measurements Sheet ───────────────────────────────────────────────────────

const MEASURE_FIELDS = ['chest', 'waist', 'hips', 'arms', 'thighs'] as const

function MeasurementsSheet({
  visible, onClose, onSaved,
}: { visible: boolean; onClose: () => void; onSaved: () => void }) {
  const [vals, setVals] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState('')

  const save = async () => {
    const payload: Record<string, number> = {}
    MEASURE_FIELDS.forEach((f) => { if (vals[f]) payload[f] = parseFloat(vals[f]) })
    if (!Object.keys(payload).length) { setErr('Enter at least one measurement'); return }
    setSaving(true)
    try {
      await progressService.logMeasurements(payload)
      onSaved()
      setVals({})
      onClose()
    } catch { setErr('Failed to save. Try again.') }
    finally { setSaving(false) }
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <View style={sheet.overlay}>
          <ScrollView style={sheet.box} contentContainerStyle={{ paddingBottom: 32 }}>
            <View style={sheet.handle} />
            <Text style={sheet.title}>Update Measurements</Text>
            {!!err && <Text style={sheet.err}>{err}</Text>}
            {MEASURE_FIELDS.map((f) => (
              <View key={f} style={{ marginBottom: 10 }}>
                <Text style={sheet.fieldLabel}>{f.charAt(0).toUpperCase() + f.slice(1)} (cm)</Text>
                <TextInput
                  style={sheet.input}
                  placeholder={`Enter ${f}`}
                  placeholderTextColor="#8E8E93"
                  value={vals[f] ?? ''}
                  onChangeText={(v) => setVals((p) => ({ ...p, [f]: v }))}
                  keyboardType="decimal-pad"
                />
              </View>
            ))}
            <View style={sheet.btnRow}>
              <TouchableOpacity style={sheet.cancelBtn} onPress={onClose}>
                <Text style={sheet.cancelTxt}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={sheet.saveBtn} onPress={save} disabled={saving}>
                {saving ? <ActivityIndicator color="#fff" /> : <Text style={sheet.saveTxt}>Save</Text>}
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  )
}

const sheet = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: '#000000AA', justifyContent: 'flex-end' },
  box: { backgroundColor: '#1C1C1E', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24 },
  handle: { width: 40, height: 4, backgroundColor: '#38383A', borderRadius: 2, alignSelf: 'center', marginBottom: 20 },
  title: { fontFamily: 'Poppins_800ExtraBold', fontSize: 20, color: '#FFFFFF', marginBottom: 16 },
  err: { color: '#FF3B30', fontFamily: 'Poppins_500Medium', fontSize: 13, marginBottom: 10 },
  input: { backgroundColor: '#2C2C2E', color: '#FFFFFF', borderRadius: 12, padding: 16, fontSize: 15, fontFamily: 'Poppins_500Medium' },
  fieldLabel: { color: '#8E8E93', fontSize: 13, fontFamily: 'Poppins_600SemiBold', marginBottom: 6, textTransform: 'capitalize' },
  btnRow: { flexDirection: 'row', gap: 12, marginTop: 24 },
  cancelBtn: { flex: 1, paddingVertical: 16, borderRadius: 14, backgroundColor: '#2C2C2E', alignItems: 'center' },
  cancelTxt: { color: '#8E8E93', fontFamily: 'Poppins_700Bold' },
  saveBtn: { flex: 1, paddingVertical: 16, borderRadius: 14, backgroundColor: '#FF6B00', alignItems: 'center' },
  saveTxt: { color: '#FFFFFF', fontFamily: 'Poppins_700Bold' },
})

// ─── Main Screen ──────────────────────────────────────────────────────────────

export default function ProgressTab() {
  const router = useRouter()

  // Stores
  const overview      = useProgressStore((s: any) => s.overview)
  const weightHistory = useProgressStore((s: any) => s.weightHistory) as WeightEntry[]
  const predictions   = useProgressStore((s: any) => s.predictions)
  const setOverview   = useProgressStore((s: any) => s.setOverview)
  const setWeightHistory = useProgressStore((s: any) => s.setWeightHistory)
  const addWeightEntry   = useProgressStore((s: any) => s.addWeightEntry)
  const setPredictions   = useProgressStore((s: any) => s.setPredictions)
  const user = useAuthStore((s: any) => s.user)

  // UI state
  const [activeTab, setActiveTab]           = useState<Tab>('body')
  const [period, setPeriod]                 = useState<Period>('7d')
  const [showWeightSheet, setShowWeightSheet]       = useState(false)
  const [showMeasureSheet, setShowMeasureSheet]     = useState(false)
  const [loadingOverview, setLoadingOverview]       = useState(true)
  const [loadingHistory, setLoadingHistory]         = useState(false)
  const [loadingPredictions, setLoadingPredictions] = useState(false)
  const showToast = (msg: string) => {
    Toast.show({ type: 'success', text1: 'Success', text2: msg })
  }

  // ── Fetch overview ──────────────────────────────────────────────────────────
  const fetchOverview = useCallback(async () => {
    setLoadingOverview(true)
    try {
      const res = await progressService.getOverview() as any
      setOverview(res?.overview ?? res)
    } catch { /* show empty state */ }
    finally { setLoadingOverview(false) }
  }, [])

  // ── Fetch weight history ────────────────────────────────────────────────────
  const fetchHistory = useCallback(async (p: Period) => {
    setLoadingHistory(true)
    try {
      const res = await progressService.getWeightHistory(p) as any
      const arr = Array.isArray(res) ? res : (res?.history ?? res?.weightHistory ?? [])
      setWeightHistory(arr)
    } catch { setWeightHistory([]) }
    finally { setLoadingHistory(false) }
  }, [])

  useEffect(() => {
    fetchOverview()
    fetchHistory('7d')
  }, [])

  const handlePeriodChange = (p: Period) => {
    Haptics.selectionAsync()
    setPeriod(p)
    fetchHistory(p)
  }

  // ── Derived values ──────────────────────────────────────────────────────────
  const currentWeight = overview?.latestWeight ?? user?.weight ?? null
  const firstWeight = weightHistory.length > 0 ? weightHistory[weightHistory.length - 1]?.weight : null
  
  // Calculate weight progress logic
  let weightProgress = 0
  if (currentWeight && firstWeight && user?.targetWeight) {
    const totalDiff = Math.abs(firstWeight - user.targetWeight)
    const currDiff = Math.abs(currentWeight - user.targetWeight)
    if (totalDiff > 0) {
      weightProgress = Math.max(0, 100 - (currDiff / totalDiff) * 100)
    }
  } else if (currentWeight) {
    weightProgress = 50 // fallback if no target
  }

  // Fake workout/habit stats for UI representation (since real data isn't in overview yet)
  const workoutCompletion = 80
  const habitScore = 65

  const latestMeasurement: Measurement | null = overview?.last7Measurements?.[0] ?? null
  const recentPRs: PR[] = overview?.recentPRs ?? []

  // ── Weight chart data ───────────────────────────────────────────────────────
  const sortedHistory = [...weightHistory].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
  
  const chartData = sortedHistory.length >= 2 ? {
    labels: sortedHistory.map((w) => formatShortDate(w.date)),
    datasets: [{
      data: sortedHistory.map((w) => w.weight),
    }],
  } : null

  // ── Predictions chart (actual + predicted) ──────────────────────────────────
  const predChartData = (() => {
    if (!predictions?.weeklyWeightData?.length) return null
    const pts = predictions.weeklyWeightData as { week: number; weight: number; isPredicted?: boolean }[]
    const actual    = pts.filter((p) => !p.isPredicted)
    const predicted = pts.filter((p) => p.isPredicted)
    if (!actual.length && !predicted.length) return null
    const allPts = [...actual, ...predicted]
    return {
      labels: allPts.map((p) => `W${p.week}`),
      datasets: [
        { data: actual.map((p) => p.weight),    color: () => '#FF6B00',    strokeWidth: 2 },
        { data: predicted.map((p) => p.weight), color: () => '#4CAF82',    strokeWidth: 2, strokeDasharray: [5, 3] },
      ],
    }
  })()

  const handleGeneratePredictions = async () => {
    setLoadingPredictions(true)
    try {
      const res = await progressService.getPredictions() as any
      setPredictions(res?.prediction ?? res?.data ?? res)
    } catch { /* empty state stays */ }
    finally { setLoadingPredictions(false) }
  }

  const periodLabels: Record<Period, string> = {
    '7d': '1W',
    '30d': '1M',
    '90d': '3M',
    'all': 'All'
  }

  // ── Render ──────────────────────────────────────────────────────────────────
  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar style="light" backgroundColor="#000000" />

      {/* HEADER */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Progress</Text>
      </View>

      {/* SUB TABS */}
      <View style={styles.tabBar}>
        {(['body', 'strength', 'predictions'] as Tab[]).map((t) => (
          <TouchableOpacity
            key={t}
            style={[styles.tabItem, activeTab === t && styles.tabItemActive]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
              setActiveTab(t)
            }}
            activeOpacity={0.8}
          >
            <Text style={[styles.tabLabel, activeTab === t && styles.tabLabelActive]}>
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* ══════════════════════════════════════════════════════════════════
            BODY TAB
        ══════════════════════════════════════════════════════════════════ */}
        {activeTab === 'body' && (
          <>
            {/* 3 RING CHARTS ROW */}
            <View style={styles.ringsRow}>
              <RingChart 
                value={currentWeight != null ? currentWeight : '--'} 
                unit="kg" 
                label="Weight" 
                color="#FF6B00" 
                progress={weightProgress} 
              />
              <RingChart 
                value={`${workoutCompletion}%`} 
                unit="" 
                label="Workouts" 
                color="#34C759" 
                progress={workoutCompletion} 
              />
              <RingChart 
                value={`${habitScore}%`} 
                unit="" 
                label="Habits" 
                color="#0A84FF" 
                progress={habitScore} 
              />
            </View>

            {/* PERIOD TABS */}
            <View style={styles.periodRow}>
              {(['7d', '30d', '90d', 'all'] as Period[]).map((p) => (
                <TouchableOpacity
                  key={p}
                  style={[styles.periodBtn, period === p && styles.periodBtnActive]}
                  onPress={() => handlePeriodChange(p)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.periodBtnText, period === p && { color: '#000000' }]}>
                    {periodLabels[p]}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* WEIGHT CHART (MOUNTAIN AREA) */}
            <View style={styles.chartContainer}>
              {loadingHistory ? (
                <View style={styles.chartPlaceholder}>
                  <ActivityIndicator color="#FF6B00" />
                </View>
              ) : !chartData ? (
                <View style={styles.chartPlaceholder}>
                  <EmptyState 
                    icon="📉"
                    title="No Weight Data"
                    subtitle="Log your weight to see progress charts."
                    btnText="Log Weight"
                    onPressBtn={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
                      setShowWeightSheet(true)
                    }}
                  />
                </View>
              ) : (
                <LineChart
                  data={chartData}
                  width={SCREEN_W - 32}
                  height={220}
                  chartConfig={CHART_CFG}
                  bezier
                  withDots={false}
                  withInnerLines={false}
                  withOuterLines={false}
                  withVerticalLines={false}
                  style={{ borderRadius: 16, marginLeft: -16 }}
                />
              )}
            </View>

            <TouchableOpacity style={styles.logBtn} onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
              setShowWeightSheet(true)
            }} activeOpacity={0.85}>
              <Text style={styles.logBtnText}>+ Log Weight</Text>
            </TouchableOpacity>

            {/* Body measurements */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Measurements</Text>
              {latestMeasurement ? (
                <>
                  <View style={styles.measureGrid}>
                    {MEASURE_FIELDS.map((f) => {
                      const val = (latestMeasurement as any)[f]
                      return (
                        <View key={f} style={styles.measureCell}>
                          <Text style={styles.measureLabel}>{f.charAt(0).toUpperCase() + f.slice(1)}</Text>
                          <Text style={styles.measureVal}>{val != null ? `${val} cm` : '—'}</Text>
                        </View>
                      )
                    })}
                  </View>
                  {latestMeasurement.date && (
                    <Text style={styles.measureUpdated}>
                      Updated {daysSince(latestMeasurement.date)} days ago
                    </Text>
                  )}
                </>
              ) : (
                <View style={{ paddingVertical: 16 }}>
                  <Text style={styles.emptyText}>Track your measurements for better insights</Text>
                </View>
              )}
              <TouchableOpacity style={styles.outlineBtn} onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
                setShowMeasureSheet(true)
              }} activeOpacity={0.85}>
                <Text style={styles.outlineBtnText}>
                  {latestMeasurement ? 'Update Measurements' : 'Add Measurements'}
                </Text>
              </TouchableOpacity>
            </View>
          </>
        )}

        {/* ══════════════════════════════════════════════════════════════════
            STRENGTH TAB
        ══════════════════════════════════════════════════════════════════ */}
        {activeTab === 'strength' && (
          <>
            {recentPRs.length === 0 ? (
              <View style={{ paddingTop: 20 }}>
                <EmptyState 
                  icon="🏋️"
                  title="No strength data yet"
                  subtitle="Complete workouts to track your personal records."
                  btnText="Go to Train Tab"
                  onPressBtn={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
                    router.push('/(tabs)/workout' as any)
                  }}
                />
              </View>
            ) : (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Personal Records</Text>
                {recentPRs.map((pr, i) => {
                  const isNew = pr.date && daysSince(pr.date) <= 7
                  return (
                    <View
                      key={i}
                      style={[styles.prRow, i < recentPRs.length - 1 && styles.prRowBorder]}
                    >
                      <View style={{ flex: 1 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                          <Text style={styles.prName}>{pr.exerciseName}</Text>
                          {isNew && <Text style={styles.prNewBadge}>🏆 New PR!</Text>}
                        </View>
                        <Text style={styles.prDetail}>
                          Best: {pr.maxWeightKg}kg × {pr.maxReps} reps
                        </Text>
                      </View>
                      <Text style={styles.prDate}>
                        {pr.date ? formatShortDate(pr.date) : ''}
                      </Text>
                    </View>
                  )
                })}
              </View>
            )}
          </>
        )}

        {/* ══════════════════════════════════════════════════════════════════
            PREDICTIONS TAB
        ══════════════════════════════════════════════════════════════════ */}
        {activeTab === 'predictions' && (
          <>
            {weightHistory.length < 3 ? (
              <View style={{ paddingTop: 20 }}>
                <EmptyState 
                  icon="📊"
                  title="More data needed"
                  subtitle={`${weightHistory.length} / 3 weight entries logged. AI needs more data for predictions.`}
                  btnText="Log Weight"
                  onPressBtn={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
                    setShowWeightSheet(true)
                  }}
                />
              </View>
            ) : !predictions ? (
              <View style={styles.card}>
                <Text style={styles.predReadyIcon}>🤖</Text>
                <Text style={styles.cardTitle}>AI Predictions Ready</Text>
                <Text style={styles.predReadySub}>
                  Based on your {weightHistory.length} weight entries
                </Text>
                <TouchableOpacity
                  style={[styles.primaryBtn, { marginTop: 16 }]}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
                    handleGeneratePredictions()
                  }}
                  disabled={loadingPredictions}
                  activeOpacity={0.85}
                >
                  {loadingPredictions
                    ? <><ActivityIndicator color="#000" size="small" /><Text style={[styles.primaryBtnText, { color: '#000', marginLeft: 8 }]}>Analyzing...</Text></>
                    : <Text style={[styles.primaryBtnText, { color: '#000' }]}>Generate Predictions</Text>
                  }
                </TouchableOpacity>
              </View>
            ) : (
              <>
                {/* 30/60/90 cards */}
                <View style={styles.predCardsRow}>
                  {[
                    { label: '30 Days', key: '30', field: 'predictedWeightAt30Days' },
                    { label: '60 Days', key: '60', field: 'predictedWeightAt60Days' },
                    { label: '90 Days', key: '90', field: 'predictedWeightAt90Days' },
                  ].map(({ label, key, field }) => {
                    const predicted = predictions?.predictions?.[key] ?? predictions?.[field] ?? null
                    const delta = predicted != null && currentWeight != null
                      ? Number((predicted - currentWeight).toFixed(1)) : null
                    return (
                      <View key={key} style={styles.predCard}>
                         <Text style={styles.predCardWeight}>
                          {predicted != null ? `${predicted}` : '—'}
                          <Text style={{ fontSize: 12, color: '#8E8E93' }}> kg</Text>
                        </Text>
                        <Text style={styles.predCardLabel}>{label}</Text>
                        {delta != null && (
                          <Text style={[styles.predCardDelta, { color: delta <= 0 ? '#4CAF82' : '#FF3B30' }]}>
                            {delta <= 0 ? `↓ ${Math.abs(delta)}` : `↑ ${delta}`}
                          </Text>
                        )}
                      </View>
                    )
                  })}
                </View>

                {/* Projection chart */}
                {predChartData && (
                  <View style={styles.chartContainer}>
                    <Text style={styles.cardTitle}>Weight Projection</Text>
                    <LineChart
                      data={predChartData}
                      width={SCREEN_W - 32}
                      height={200}
                      chartConfig={{...CHART_CFG, fillShadowGradientFromOpacity: 0.2}}
                      bezier
                      withDots={false}
                      withInnerLines={false}
                      withOuterLines={false}
                      withVerticalLines={false}
                      style={{ borderRadius: 16, marginLeft: -16, marginTop: 16 }}
                    />
                  </View>
                )}
              </>
            )}
          </>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* ── Sheets ── */}
      <LogWeightSheet
        visible={showWeightSheet}
        onClose={() => setShowWeightSheet(false)}
        onSaved={(w) => {
          addWeightEntry({ weight: w, date: new Date().toISOString() })
          const current = useProgressStore.getState().overview
          setOverview(current ? { ...current, latestWeight: w } : { latestWeight: w })
          showToast('Weight logged! 📊')
          fetchHistory(period)
        }}
      />
      <MeasurementsSheet
        visible={showMeasureSheet}
        onClose={() => setShowMeasureSheet(false)}
        onSaved={async () => {
          showToast('Measurements saved! 📏')
          await fetchOverview()
        }}
      />
    </SafeAreaView>
  )
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000000' },
  scrollContent: { padding: 16 },

  header: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8 },
  headerTitle: { fontFamily: 'Poppins_800ExtraBold', fontSize: 32, color: '#FFFFFF' },

  // Sub tabs (underline indicator)
  tabBar: { flexDirection: 'row', paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: '#1C1C1E' },
  tabItem: { marginRight: 24, paddingVertical: 12 },
  tabItemActive: { borderBottomWidth: 3, borderBottomColor: '#FF6B00' },
  tabLabel: { fontFamily: 'Poppins_600SemiBold', fontSize: 15, color: '#8E8E93' },
  tabLabelActive: { color: '#FF6B00' },

  // Ring Charts Row
  ringsRow: { flexDirection: 'row', justifyContent: 'space-between', marginVertical: 24 },

  // Period Tabs
  periodRow: { flexDirection: 'row', backgroundColor: '#1C1C1E', borderRadius: 20, padding: 4, marginBottom: 24 },
  periodBtn: { flex: 1, paddingVertical: 8, borderRadius: 16, alignItems: 'center' },
  periodBtnActive: { backgroundColor: '#FF6B00' },
  periodBtnText: { fontFamily: 'Poppins_700Bold', fontSize: 13, color: '#8E8E93' },

  // Chart Container
  chartContainer: { backgroundColor: '#000000', marginBottom: 24, overflow: 'hidden' },
  chartPlaceholder: { height: 220, alignItems: 'center', justifyContent: 'center', backgroundColor: '#1C1C1E', borderRadius: 16 },

  logBtn: { backgroundColor: '#1C1C1E', borderRadius: 16, paddingVertical: 16, alignItems: 'center', marginBottom: 24 },
  logBtnText: { fontFamily: 'Poppins_700Bold', fontSize: 15, color: '#FF6B00' },

  // Measurements Card
  card: { backgroundColor: '#1C1C1E', borderRadius: 20, padding: 20, marginBottom: 16 },
  cardTitle: { fontFamily: 'Poppins_700Bold', fontSize: 18, color: '#FFFFFF', marginBottom: 16 },
  
  measureGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  measureCell: { width: '33.33%', paddingVertical: 10, paddingRight: 8 },
  measureLabel: { fontFamily: 'Poppins_500Medium', fontSize: 12, color: '#8E8E93', textTransform: 'capitalize' },
  measureVal: { fontFamily: 'Poppins_700Bold', fontSize: 16, color: '#FFFFFF', marginTop: 4 },
  measureUpdated: { fontFamily: 'Poppins_500Medium', fontSize: 11, color: '#8E8E93', marginTop: 12 },

  outlineBtn: { marginTop: 16, paddingVertical: 14, borderRadius: 14, borderWidth: 1.5, borderColor: '#FF6B00', alignItems: 'center' },
  outlineBtnText: { fontFamily: 'Poppins_700Bold', fontSize: 14, color: '#FF6B00' },

  // Buttons
  primaryBtn: { backgroundColor: '#FF6B00', borderRadius: 16, paddingVertical: 16, alignItems: 'center', flexDirection: 'row', justifyContent: 'center' },
  primaryBtnText: { fontFamily: 'Poppins_800ExtraBold', color: '#FFFFFF', fontSize: 15 },

  // PR Rows
  prRow: { paddingVertical: 16 },
  prRowBorder: { borderBottomWidth: 1, borderBottomColor: '#2C2C2E' },
  prName: { fontFamily: 'Poppins_700Bold', fontSize: 16, color: '#FFFFFF' },
  prNewBadge: { fontFamily: 'Poppins_700Bold', fontSize: 11, color: '#FFD700', backgroundColor: '#FFD70022', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  prDetail: { fontFamily: 'Poppins_500Medium', fontSize: 14, color: '#FF6B00', marginTop: 4 },
  prDate: { fontFamily: 'Poppins_500Medium', fontSize: 12, color: '#8E8E93', marginTop: 8 },

  // Empty states
  progressBarWrap: { width: '100%', height: 8, backgroundColor: '#2C2C2E', borderRadius: 4, overflow: 'hidden', marginVertical: 16 },
  progressBarFill: { height: 8, backgroundColor: '#FF6B00', borderRadius: 4 },
  progressBarLabel: { fontFamily: 'Poppins_600SemiBold', fontSize: 13, color: '#8E8E93', marginBottom: 24 },

  predReadyIcon: { fontSize: 40, marginBottom: 12 },
  predReadySub: { fontFamily: 'Poppins_500Medium', fontSize: 14, color: '#8E8E93', marginTop: 4 },

  // Prediction row
  predCardsRow: { flexDirection: 'row', gap: 12, marginBottom: 24 },
  predCard: { flex: 1, backgroundColor: '#1C1C1E', borderRadius: 16, padding: 16, alignItems: 'center' },
  predCardLabel: { fontFamily: 'Poppins_600SemiBold', fontSize: 12, color: '#8E8E93', marginTop: 4 },
  predCardWeight: { fontFamily: 'Poppins_800ExtraBold', fontSize: 20, color: '#FFFFFF' },
  predCardDelta: { fontFamily: 'Poppins_700Bold', fontSize: 13, marginTop: 8 },
  emptyText: { color: '#8E8E93', fontSize: 13, fontFamily: 'Poppins_400Regular', textAlign: 'center' },
})
