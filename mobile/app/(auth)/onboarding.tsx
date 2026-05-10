import React, { useState, useCallback, useRef, useEffect } from 'react'
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  ActivityIndicator, Modal, Dimensions, StatusBar, Animated, Platform
} from 'react-native'
import { useRouter } from 'expo-router'
import { LinearGradient } from 'expo-linear-gradient'
import { Ionicons } from '@expo/vector-icons'
import api from '../../src/services/api'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import * as Haptics from 'expo-haptics'

const { width: SCREEN_WIDTH } = Dimensions.get('window')
const CARD_WIDTH = (SCREEN_WIDTH - 52) / 2

// ─── Types ────────────────────────────────────────────────────────────────────
type WorkoutMode = 'gym' | 'home' | 'yoga' | 'zumba'
type FitnessGoal = 'fat_loss' | 'muscle_gain' | 'recomposition' | 'endurance' | 'flexibility' | 'general_fitness'
type ExperienceLevel = 'beginner' | 'intermediate' | 'advanced'
type DietType = 'veg' | 'non_veg' | 'jain' | 'vegan'
type Region = 'north_indian' | 'south_indian' | 'east_indian' | 'west_indian' | 'pan_indian'
type InjurySeverity = 'mild' | 'moderate' | 'severe'

interface InjuryEntry {
  bodyPart: string
  severity: InjurySeverity
}

interface FormData {
  primaryMode: WorkoutMode | null
  additionalModes: WorkoutMode[]
  height: number
  weight: number
  targetWeight: number
  gender: 'male' | 'female' | 'other' | null
  dateOfBirth: string | null
  fitnessGoal: FitnessGoal | null
  experienceLevel: ExperienceLevel | null
  weeklyWorkoutDays: number
  sessionDuration: number
  availableEquipment: string[]
  dietType: DietType | null
  region: Region | null
  dailyFoodBudget: number
  allergies: string[]
  injuries: InjuryEntry[]
  notificationTime: string
  termsAccepted: boolean
}

// ─── Static Data ──────────────────────────────────────────────────────────────
const MODES: { key: WorkoutMode; icon: string; title: string; desc: string; color: string }[] = [
  { key: 'gym',   icon: '🏋️', title: 'Gym',   desc: 'Weights & machines', color: '#FF6B00' },
  { key: 'home',  icon: '🏠', title: 'Home',  desc: 'Minimal equipment',  color: '#0A84FF' },
  { key: 'yoga',  icon: '🧘', title: 'Yoga',  desc: 'Mindful movement',   color: '#34C759' },
  { key: 'zumba', icon: '💃', title: 'Zumba', desc: 'Energetic cardio',   color: '#FF375F' },
]

const GOALS: { key: FitnessGoal; icon: string; title: string; desc: string }[] = [
  { key: 'fat_loss',        icon: '🔥', title: 'Fat Loss',        desc: 'Look leaner' },
  { key: 'muscle_gain',     icon: '💪', title: 'Muscle Gain',     desc: 'Build strength' },
  { key: 'recomposition',   icon: '⚖️', title: 'Recomposition',   desc: 'Fat to muscle' },
  { key: 'endurance',       icon: '🏃', title: 'Endurance',       desc: 'Stamina base' },
  { key: 'flexibility',     icon: '🧘', title: 'Flexibility',     desc: 'Mobility focus' },
  { key: 'general_fitness', icon: '🌟', title: 'General Fitness', desc: 'Active living' },
]

const EQUIPMENT_BY_MODE: Record<WorkoutMode, string[]> = {
  gym:   ['Barbell', 'Dumbbells', 'Cable Machine', 'Squat Rack', 'Bench', 'Resistance Bands', 'Kettlebell', 'Pull-up Bar', 'Leg Press', 'Smith Machine', 'Cardio Machines', 'Full Gym'],
  home:  ['Dumbbells', 'Resistance Bands', 'Pull-up Bar', 'No Equipment'],
  yoga:  ['Yoga Mat', 'Open Space', 'Music Speaker'],
  zumba: ['Yoga Mat', 'Open Space', 'Music Speaker'],
}

const DIET_TYPES: { key: DietType; icon: string; title: string; desc: string; color: string }[] = [
  { key: 'veg',     icon: '🥗', title: 'Vegetarian', desc: 'Plant-based & dairy', color: '#34C759' },
  { key: 'non_veg', icon: '🍗', title: 'Non-Veg',    desc: 'Meat & poultry',      color: '#FF3B30' },
  { key: 'jain',    icon: '🌿', title: 'Jain',       desc: 'No root veggies',     color: '#FF9F0A' },
  { key: 'vegan',   icon: '🌱', title: 'Vegan',      desc: 'Strictly plants',     color: '#0A84FF' },
]

const REGIONS: { key: Region; label: string }[] = [
  { key: 'north_indian', label: '🌏 North Indian' },
  { key: 'south_indian', label: '🌴 South Indian' },
  { key: 'east_indian',  label: '🌊 East Indian' },
  { key: 'west_indian',  label: '🌅 West Indian' },
  { key: 'pan_indian',   label: '🇮🇳 Pan Indian' },
]

const ALLERGY_OPTIONS = ['Dairy', 'Gluten', 'Nuts', 'Eggs', 'Soy', 'Shellfish', 'None']
const INJURY_PARTS = ['Knee', 'Lower Back', 'Shoulder', 'Wrist', 'Ankle', 'Hip', 'Neck', 'Elbow', 'No injuries']

const STEP_TITLES = [
  'Mode Selection',
  'Body Stats',
  'Goal Selection',
  'Training Setup',
  'Nutrition & Diet',
  'Injuries & Health',
]

const STEP_SUBTITLES = [
  'How do you want to train?',
  'Let\'s calculate your baseline.',
  'What are we working towards?',
  'Tailor your weekly routine.',
  'Fueling your fitness journey.',
  'Keeping you safe and healthy.',
]

// ─── Helpers ──────────────────────────────────────────────────────────────────
function calcBMI(weight: number, height: number): number {
  if (!weight || !height) return 0
  const h = height / 100
  return Math.round((weight / (h * h)) * 10) / 10
}

function bmiLabel(bmi: number): { label: string; color: string } {
  if (bmi < 18.5) return { label: 'Underweight', color: '#0A84FF' }
  if (bmi < 25)   return { label: 'Normal',      color: '#34C759' }
  if (bmi < 30)   return { label: 'Overweight',  color: '#FF9F0A' }
  return          { label: 'Obese',       color: '#FF3B30' }
}

function budgetLabel(budget: number): string {
  if (budget <= 200) return 'Budget-friendly meals'
  if (budget <= 350) return 'Moderate & varied'
  return 'Premium & protein-rich'
}

// ─── Custom UI Components ─────────────────────────────────────────────────────

function Stepper({ value, unit, onDec, onInc }: { value: string | number; unit?: string; onDec: () => void; onInc: () => void }) {
  return (
    <View style={styles.stepperContainer}>
      <TouchableOpacity onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); onDec(); }} style={styles.stepperBtn} activeOpacity={0.7}>
        <Text style={styles.stepperBtnText}>−</Text>
      </TouchableOpacity>
      <View style={styles.stepperValueContainer}>
        <Text style={styles.stepperValueText}>{value}</Text>
        {unit && <Text style={styles.stepperValueUnit}>{unit}</Text>}
      </View>
      <TouchableOpacity onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); onInc(); }} style={styles.stepperBtn} activeOpacity={0.7}>
        <Text style={styles.stepperBtnText}>+</Text>
      </TouchableOpacity>
    </View>
  )
}

function CustomSlider({ value, min, max, onChange }: { value: number, min: number, max: number, onChange: (v: number) => void }) {
  const [trackWidth, setTrackWidth] = useState(0);
  const handleTouch = (evt: any) => {
    if (!trackWidth) return;
    const loc = evt.nativeEvent.locationX;
    const pct = Math.max(0, Math.min(1, loc / trackWidth));
    const val = Math.round(min + pct * (max - min));
    onChange(val);
  }
  return (
    <View 
      style={styles.sliderWrap}
      onLayout={e => setTrackWidth(e.nativeEvent.layout.width)}
      onStartShouldSetResponder={() => true}
      onResponderGrant={handleTouch}
      onResponderMove={handleTouch}
    >
      <View style={styles.sliderTrackBg}>
        <View style={[styles.sliderTrackFill, { width: `${((value-min)/(max-min))*100}%` }]} />
      </View>
      <View style={[styles.sliderThumb, { left: `${((value-min)/(max-min))*100}%` }]} />
    </View>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function Onboarding() {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(false)

  const [form, setForm] = useState<FormData>({
    primaryMode: null,
    additionalModes: [],
    height: 170,
    weight: 70,
    targetWeight: 65,
    gender: null,
    dateOfBirth: null,
    fitnessGoal: null,
    experienceLevel: null,
    weeklyWorkoutDays: 4,
    sessionDuration: 45,
    availableEquipment: [],
    dietType: null,
    region: null,
    dailyFoodBudget: 250,
    allergies: [],
    injuries: [],
    notificationTime: '07:00',
    termsAccepted: false,
  })

  const progressAnim = useRef(new Animated.Value(1)).current
  useEffect(() => {
    Animated.timing(progressAnim, { toValue: step, duration: 300, useNativeDriver: false }).start()
  }, [step])

  const update = useCallback(<K extends keyof FormData>(key: K, value: FormData[K]) => {
    Haptics.selectionAsync()
    setForm(f => ({ ...f, [key]: value }))
  }, [])

  // Validation
  const canProceed = () => {
    if (step === 1) return !!form.primaryMode
    if (step === 2) return !!form.height && !!form.weight && !!form.targetWeight && !!form.gender
    if (step === 3) return !!form.fitnessGoal
    if (step === 4) return !!form.experienceLevel
    if (step === 5) return !!form.dietType && !!form.region
    if (step === 6) return form.termsAccepted
    return true
  }

  const next = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
    if (canProceed()) setStep(s => Math.min(6, s + 1))
  }
  const back = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
    setStep(s => Math.max(1, s - 1))
  }

  const complete = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
    if (!canProceed()) return
    setLoading(true)
    try {
      const payload: Record<string, any> = {
        height: form.height,
        weight: form.weight,
        targetWeight: form.targetWeight,
        fitnessGoal: form.fitnessGoal,
        experienceLevel: form.experienceLevel,
        weeklyWorkoutDays: form.weeklyWorkoutDays,
        sessionDuration: form.sessionDuration,
        availableEquipment: form.availableEquipment,
        dietType: form.dietType,
        region: form.region,
        dailyFoodBudget: form.dailyFoodBudget,
        notificationTime: form.notificationTime,
        workoutMode: form.primaryMode === 'gym' ? 'gym' : form.primaryMode === 'home' ? 'home' : 'both',
        gender: form.gender,
      }
      if (form.allergies.length > 0) payload.allergies = form.allergies.filter(a => a !== 'None')

      const realInjuries = form.injuries.filter(i => i.bodyPart !== 'No injuries')
      if (realInjuries.length > 0) {
        payload.injuries = realInjuries.map(i => ({
          bodyPart: i.bodyPart.toLowerCase().replace(/\s+/g, '_'),
          severity: i.severity,
        }))
      }

      await api.post('/user/onboarding', payload)
      router.replace('/(auth)/plan-building' as any)
    } catch (e: any) {
      console.warn(e)
    } finally {
      setLoading(false)
    }
  }

  // ── Step Renderers ────────────────────────────────────────────────────────────

  const renderStep1 = () => (
    <View style={styles.grid}>
      {MODES.map(m => {
        const isPrimary = form.primaryMode === m.key
        return (
          <TouchableOpacity
            key={m.key}
            activeOpacity={0.8}
            style={[styles.card, isPrimary && { borderColor: m.color, backgroundColor: m.color + '15' }]}
            onPress={() => update('primaryMode', m.key)}
          >
            {isPrimary && (
              <View style={[styles.checkCircle, { backgroundColor: m.color }]}>
                <Ionicons name="checkmark" size={12} color="#FFF" />
              </View>
            )}
            <Text style={{ fontSize: 36, marginBottom: 12 }}>{m.icon}</Text>
            <Text style={styles.cardTitle}>{m.title}</Text>
            <Text style={styles.cardDesc}>{m.desc}</Text>
          </TouchableOpacity>
        )
      })}
    </View>
  )

  const renderStep2 = () => {
    const bmi = calcBMI(form.weight, form.height)
    const bmiInfo = bmiLabel(bmi)

    return (
      <View>
        <Text style={styles.inputLabel}>HEIGHT</Text>
        <Stepper value={form.height} unit="cm" onDec={() => update('height', form.height - 1)} onInc={() => update('height', form.height + 1)} />

        <Text style={styles.inputLabel}>CURRENT WEIGHT</Text>
        <Stepper value={form.weight} unit="kg" onDec={() => update('weight', form.weight - 0.5)} onInc={() => update('weight', form.weight + 0.5)} />

        <Text style={styles.inputLabel}>TARGET WEIGHT</Text>
        <Stepper value={form.targetWeight} unit="kg" onDec={() => update('targetWeight', form.targetWeight - 0.5)} onInc={() => update('targetWeight', form.targetWeight + 0.5)} />

        <Text style={styles.inputLabel}>GENDER</Text>
        <View style={styles.pillRow}>
          {(['male', 'female', 'other'] as const).map(g => {
            const selected = form.gender === g
            return (
              <TouchableOpacity key={g} style={[styles.pill, selected && styles.pillSelected]} onPress={() => update('gender', g)}>
                <Text style={[styles.pillText, selected && styles.pillTextSelected]}>{g.toUpperCase()}</Text>
              </TouchableOpacity>
            )
          })}
        </View>

        {bmi > 0 && (
          <View style={styles.bmiCard}>
            <Text style={styles.bmiLabel}>BMI: <Text style={{ color: '#FF6B00', fontWeight: '800' }}>{bmi}</Text></Text>
            <View style={[styles.bmiBadge, { backgroundColor: bmiInfo.color + '20' }]}>
              <Text style={{ color: bmiInfo.color, fontSize: 12, fontWeight: '700' }}>{bmiInfo.label.toUpperCase()}</Text>
            </View>
          </View>
        )}
      </View>
    )
  }

  const renderStep3 = () => (
    <View style={styles.grid}>
      {GOALS.map(g => {
        const selected = form.fitnessGoal === g.key
        return (
          <TouchableOpacity
            key={g.key}
            activeOpacity={0.8}
            style={[styles.card, { height: 100, flexDirection: 'row', padding: 16 }, selected && { borderColor: '#FF6B00', backgroundColor: '#FF6B0015' }]}
            onPress={() => update('fitnessGoal', g.key)}
          >
            <Text style={{ fontSize: 28, marginRight: 12 }}>{g.icon}</Text>
            <View style={{ flex: 1, justifyContent: 'center' }}>
              <Text style={[styles.cardTitle, { textAlign: 'left' }, selected && { color: '#FF6B00' }]}>{g.title}</Text>
              <Text style={[styles.cardDesc, { textAlign: 'left' }]}>{g.desc}</Text>
            </View>
          </TouchableOpacity>
        )
      })}
    </View>
  )

  const renderStep4 = () => {
    const equipment = form.primaryMode ? EQUIPMENT_BY_MODE[form.primaryMode] : []
    return (
      <View>
        <Text style={styles.inputLabel}>EXPERIENCE LEVEL</Text>
        <View style={styles.pillRow}>
          {([ { key: 'beginner', label: 'Beginner' }, { key: 'intermediate', label: 'Intermediate' }, { key: 'advanced', label: 'Advanced' } ] as const).map(e => {
            const selected = form.experienceLevel === e.key
            return (
              <TouchableOpacity key={e.key} style={[styles.pill, selected && styles.pillSelected]} onPress={() => update('experienceLevel', e.key)}>
                <Text style={[styles.pillText, selected && styles.pillTextSelected]}>{e.label}</Text>
              </TouchableOpacity>
            )
          })}
        </View>

        <Text style={styles.inputLabel}>DAYS PER WEEK</Text>
        <View style={styles.pillRow}>
          {[2,3,4,5,6].map(d => {
            const selected = form.weeklyWorkoutDays === d
            return (
              <TouchableOpacity key={d} style={[styles.pill, selected && styles.pillSelected]} onPress={() => update('weeklyWorkoutDays', d)}>
                <Text style={[styles.pillText, selected && styles.pillTextSelected]}>{d} Days</Text>
              </TouchableOpacity>
            )
          })}
        </View>

        <Text style={styles.inputLabel}>SESSION DURATION</Text>
        <View style={styles.pillRow}>
          {[30, 45, 60, 90].map(m => {
            const selected = form.sessionDuration === m
            return (
              <TouchableOpacity key={m} style={[styles.pill, selected && styles.pillSelected]} onPress={() => update('sessionDuration', m)}>
                <Text style={[styles.pillText, selected && styles.pillTextSelected]}>{m} min</Text>
              </TouchableOpacity>
            )
          })}
        </View>

        {equipment.length > 0 && (
          <>
            <Text style={styles.inputLabel}>AVAILABLE EQUIPMENT</Text>
            <View style={styles.pillRow}>
              {equipment.map(eq => {
                const selected = form.availableEquipment.includes(eq)
                return (
                  <TouchableOpacity
                    key={eq}
                    style={[styles.pill, selected && styles.pillSelected]}
                    onPress={() => update('availableEquipment', selected ? form.availableEquipment.filter(e => e !== eq) : [...form.availableEquipment, eq])}
                  >
                    <Text style={[styles.pillText, selected && styles.pillTextSelected]}>{eq}</Text>
                  </TouchableOpacity>
                )
              })}
            </View>
          </>
        )}
      </View>
    )
  }

  const renderStep5 = () => (
    <View>
      <Text style={styles.inputLabel}>DIET TYPE</Text>
      <View style={styles.grid}>
        {DIET_TYPES.map(d => {
          const selected = form.dietType === d.key
          return (
            <TouchableOpacity
              key={d.key}
              style={[styles.card, { height: 120 }, selected && { borderColor: d.color, backgroundColor: d.color + '15' }]}
              onPress={() => update('dietType', d.key)}
            >
              {selected && (
                <View style={[styles.checkCircle, { backgroundColor: d.color }]}>
                  <Ionicons name="checkmark" size={12} color="#FFF" />
                </View>
              )}
              <Text style={{ fontSize: 28, marginBottom: 8 }}>{d.icon}</Text>
              <Text style={[styles.cardTitle, { fontSize: 15 }]}>{d.title}</Text>
            </TouchableOpacity>
          )
        })}
      </View>

      <Text style={styles.inputLabel}>CUISINE REGION</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20, paddingHorizontal: 20 }}>
        <View style={styles.scrollPillRow}>
          {REGIONS.map(r => {
            const selected = form.region === r.key
            return (
              <TouchableOpacity key={r.key} style={[styles.pill, selected && styles.pillSelected]} onPress={() => update('region', r.key)}>
                <Text style={[styles.pillText, selected && styles.pillTextSelected]}>{r.label}</Text>
              </TouchableOpacity>
            )
          })}
        </View>
      </ScrollView>

      <Text style={styles.inputLabel}>DAILY BUDGET (₹{form.dailyFoodBudget})</Text>
      <CustomSlider value={form.dailyFoodBudget} min={100} max={600} onChange={v => update('dailyFoodBudget', v)} />
      <Text style={{ textAlign: 'center', color: '#8E8E93', fontSize: 13, fontFamily: 'Poppins_400Regular', marginTop: 12 }}>
        {budgetLabel(form.dailyFoodBudget)}
      </Text>

      <Text style={styles.inputLabel}>ALLERGIES (Optional)</Text>
      <View style={styles.pillRow}>
        {ALLERGY_OPTIONS.map(a => {
          const selected = form.allergies.includes(a)
          return (
            <TouchableOpacity
              key={a}
              style={[styles.pill, selected && styles.pillSelected]}
              onPress={() => {
                if (a === 'None') update('allergies', selected ? [] : ['None'])
                else update('allergies', selected ? form.allergies.filter(x => x !== a) : [...form.allergies.filter(x => x !== 'None'), a])
              }}
            >
              <Text style={[styles.pillText, selected && styles.pillTextSelected]}>{a}</Text>
            </TouchableOpacity>
          )
        })}
      </View>
    </View>
  )

  const renderStep6 = () => (
    <View>
      <Text style={styles.inputLabel}>ANY INJURIES?</Text>
      <View style={styles.pillRow}>
        {INJURY_PARTS.map(part => {
          const entry = form.injuries.find(i => i.bodyPart === part)
          const selected = !!entry
          return (
            <View key={part} style={{ width: '100%', marginBottom: selected && part !== 'No injuries' ? 16 : 0 }}>
              <TouchableOpacity
                style={[styles.pill, { alignSelf: 'flex-start' }, selected && styles.pillSelected]}
                onPress={() => {
                  if (part === 'No injuries') {
                    update('injuries', selected ? [] : [{ bodyPart: 'No injuries', severity: 'mild' }])
                  } else {
                    const filtered = form.injuries.filter(i => i.bodyPart !== 'No injuries' && i.bodyPart !== part)
                    if (selected) update('injuries', filtered)
                    else update('injuries', [...filtered, { bodyPart: part, severity: 'mild' }])
                  }
                }}
              >
                <Text style={[styles.pillText, selected && styles.pillTextSelected]}>{part}</Text>
              </TouchableOpacity>
              
              {selected && part !== 'No injuries' && (
                <View style={styles.severityRow}>
                  {(['mild', 'moderate', 'severe'] as const).map(sev => {
                    const sColors = { mild: '#34C759', moderate: '#FF9F0A', severe: '#FF3B30' }
                    const isSev = entry.severity === sev
                    return (
                      <TouchableOpacity
                        key={sev}
                        style={[styles.sevPill, isSev && { backgroundColor: sColors[sev] }]}
                        onPress={() => update('injuries', form.injuries.map(i => i.bodyPart === part ? { ...i, severity: sev } : i))}
                      >
                        <Text style={[styles.sevPillText, isSev && { color: '#FFF' }]}>{sev.toUpperCase()}</Text>
                      </TouchableOpacity>
                    )
                  })}
                </View>
              )}
            </View>
          )
        })}
      </View>

      <View style={styles.termsBox}>
        <TouchableOpacity style={[styles.checkbox, form.termsAccepted && styles.checkboxActive]} onPress={() => update('termsAccepted', !form.termsAccepted)}>
          {form.termsAccepted && <Ionicons name="checkmark" size={16} color="#FFF" />}
        </TouchableOpacity>
        <Text style={styles.termsText}>I have honestly reported my stats and agree to use Aethra responsibly.</Text>
      </View>
    </View>
  )

  const widthInt = progressAnim.interpolate({ inputRange: [1, 6], outputRange: ['16.66%', '100%'] })

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <StatusBar barStyle="light-content" backgroundColor="#000000" />
      
      {/* ── Progress Bar ── */}
      <View style={styles.progressContainer}>
        <View style={styles.progressTrack}>
          <Animated.View style={[styles.progressFill, { width: widthInt }]} />
        </View>
        <Text style={styles.progressText}>Step {step} of 6</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* ── Header ── */}
        <View style={styles.headerBox}>
          <Text style={styles.stepLabel}>STEP {step}</Text>
          <Text style={styles.title}>{STEP_TITLES[step-1]}</Text>
          <Text style={styles.subtitle}>{STEP_SUBTITLES[step-1]}</Text>
        </View>

        {/* ── Content ── */}
        {[renderStep1, renderStep2, renderStep3, renderStep4, renderStep5, renderStep6][step - 1]()}
        
      </ScrollView>

      {/* ── Footer ── */}
      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        {step > 1 && (
          <TouchableOpacity onPress={back} style={styles.backBtn} activeOpacity={0.7}>
            <Ionicons name="arrow-back" size={20} color="#8E8E93" />
            <Text style={styles.backText}>Back</Text>
          </TouchableOpacity>
        )}
        
        <TouchableOpacity
          onPress={step === 6 ? complete : next}
          disabled={!canProceed() || loading}
          activeOpacity={0.8}
          style={styles.nextBtnWrap}
        >
          <LinearGradient
            colors={['#FF6B00', '#FF8C33']}
            style={[styles.nextGradient, (!canProceed() || loading) && { opacity: 0.4 }]}
          >
            {loading ? <ActivityIndicator color="#FFF" /> : (
              <Text style={styles.nextText}>{step === 6 ? 'Complete Setup →' : 'Next →'}</Text>
            )}
          </LinearGradient>
        </TouchableOpacity>
      </View>

    </SafeAreaView>
  )
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#000000' },

  // Progress
  progressContainer: { paddingTop: 16, paddingBottom: 8 },
  progressTrack: { height: 4, backgroundColor: '#1C1C1E', borderRadius: 2, marginHorizontal: 20, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: '#FF6B00', borderRadius: 2 },
  progressText: { color: '#8E8E93', fontSize: 12, fontFamily: 'Poppins_500Medium', textAlign: 'right', marginHorizontal: 20, marginTop: 8 },

  scrollContent: { paddingHorizontal: 20, paddingBottom: 40 },

  // Step Headers
  headerBox: { marginTop: 12, marginBottom: 32 },
  stepLabel: { color: '#FF6B00', fontSize: 11, fontFamily: 'Poppins_700Bold', letterSpacing: 1 },
  title: { color: '#FFF', fontSize: 28, fontFamily: 'Poppins_800ExtraBold', marginTop: 4, lineHeight: 34 },
  subtitle: { color: '#8E8E93', fontSize: 15, fontFamily: 'Poppins_400Regular', marginTop: 6 },

  // Grid & Cards
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  card: {
    width: CARD_WIDTH, height: 140, borderRadius: 20,
    backgroundColor: '#1C1C1E', borderWidth: 2, borderColor: 'transparent',
    alignItems: 'center', justifyContent: 'center', padding: 12
  },
  cardTitle: { color: '#FFF', fontSize: 16, fontFamily: 'Poppins_700Bold', textAlign: 'center' },
  cardDesc: { color: '#8E8E93', fontSize: 12, fontFamily: 'Poppins_400Regular', textAlign: 'center', marginTop: 4 },
  checkCircle: { position: 'absolute', top: 12, right: 12, width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },

  // Labels
  inputLabel: { color: '#8E8E93', fontSize: 11, fontFamily: 'Poppins_600SemiBold', letterSpacing: 1, marginTop: 24, marginBottom: 12 },

  // Stepper
  stepperContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1C1C1E', borderRadius: 16, padding: 8, marginBottom: 16 },
  stepperBtn: { width: 52, height: 52, borderRadius: 14, backgroundColor: '#2C2C2E', alignItems: 'center', justifyContent: 'center' },
  stepperBtnText: { color: '#FF6B00', fontSize: 26, fontFamily: 'Poppins_700Bold', marginTop: -2 },
  stepperValueContainer: { flex: 1, alignItems: 'center' },
  stepperValueText: { color: '#FFF', fontSize: 42, fontFamily: 'Poppins_900Black' },
  stepperValueUnit: { color: '#8E8E93', fontSize: 14, fontFamily: 'Poppins_500Medium', marginTop: -4 },

  // BMI Card
  bmiCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#1C1C1E', borderRadius: 16, padding: 16, marginTop: 24 },
  bmiLabel: { color: '#FFF', fontSize: 16, fontFamily: 'Poppins_700Bold' },
  bmiBadge: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 8 },

  // Pills
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  scrollPillRow: { flexDirection: 'row', gap: 10, paddingRight: 40 },
  pill: { backgroundColor: '#1C1C1E', borderRadius: 12, paddingVertical: 12, paddingHorizontal: 16, borderWidth: 1, borderColor: 'transparent' },
  pillSelected: { backgroundColor: '#FF6B0020', borderColor: '#FF6B00' },
  pillText: { color: '#8E8E93', fontSize: 13, fontFamily: 'Poppins_500Medium' },
  pillTextSelected: { color: '#FF6B00', fontFamily: 'Poppins_600SemiBold' },

  // Custom Slider
  sliderWrap: { height: 40, justifyContent: 'center', paddingHorizontal: 12, marginTop: 12 },
  sliderTrackBg: { height: 6, backgroundColor: '#1C1C1E', borderRadius: 3, overflow: 'hidden' },
  sliderTrackFill: { height: 6, backgroundColor: '#FF6B00', borderRadius: 3 },
  sliderThumb: { position: 'absolute', width: 24, height: 24, borderRadius: 12, backgroundColor: '#FF6B00', transform: [{ translateX: -12 }], borderWidth: 4, borderColor: '#000000' },

  // Severity 
  severityRow: { flexDirection: 'row', gap: 8, marginTop: 8, paddingLeft: 12 },
  sevPill: { backgroundColor: '#1C1C1E', borderRadius: 8, paddingVertical: 6, paddingHorizontal: 12 },
  sevPillText: { color: '#8E8E93', fontSize: 10, fontFamily: 'Poppins_700Bold' },

  // Terms
  termsBox: { flexDirection: 'row', alignItems: 'center', marginTop: 40, backgroundColor: '#1C1C1E', padding: 16, borderRadius: 16 },
  checkbox: { width: 24, height: 24, borderRadius: 6, backgroundColor: '#2C2C2E', alignItems: 'center', justifyContent: 'center', marginRight: 12, borderWidth: 1, borderColor: '#38383A' },
  checkboxActive: { backgroundColor: '#FF6B00', borderColor: '#FF6B00' },
  termsText: { flex: 1, color: '#8E8E93', fontSize: 12, fontFamily: 'Poppins_400Regular', lineHeight: 18 },

  // Footer
  footer: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 16, backgroundColor: '#000000', borderTopWidth: 0.5, borderTopColor: '#1C1C1E' },
  backBtn: { flexDirection: 'row', alignItems: 'center', marginRight: 16, padding: 12 },
  backText: { color: '#8E8E93', fontSize: 15, fontFamily: 'Poppins_600SemiBold', marginLeft: 4 },
  nextBtnWrap: { flex: 1 },
  nextGradient: { paddingVertical: 16, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  nextText: { color: '#FFF', fontSize: 15, fontFamily: 'Poppins_700Bold' },
})
