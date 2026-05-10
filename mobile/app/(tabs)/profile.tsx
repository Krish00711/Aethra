import React, { useState, useCallback } from 'react'
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  Modal, TextInput, Switch, Alert, Image, ActivityIndicator,
  ActionSheetIOS, Platform
} from 'react-native'
import { StatusBar } from 'expo-status-bar'
import { SafeAreaView } from 'react-native-safe-area-context'
import * as ImagePicker from 'expo-image-picker'
import * as Haptics from 'expo-haptics'
import Toast from 'react-native-toast-message'
import { useRouter } from 'expo-router'
import { LinearGradient } from 'expo-linear-gradient'
import { Ionicons } from '@expo/vector-icons'
import { useAuthStore } from '../../src/store'
import { useWorkoutStore } from '../../src/store/workoutStore'
import api from '../../src/services/api'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatGoal(g: string): string {
  const map: Record<string, string> = {
    fat_loss: 'Fat Loss', muscle_gain: 'Muscle Gain',
    recomposition: 'Recomposition', endurance: 'Endurance',
    flexibility: 'Flexibility', general_fitness: 'General Fitness',
  }
  return map[g] ?? g ?? '—'
}

function formatDietType(d: string): string {
  const map: Record<string, string> = {
    veg: 'Vegetarian', non_veg: 'Non-Veg',
    jain: 'Jain', vegan: 'Vegan',
  }
  return map[d] ?? d ?? '—'
}

function formatMode(m: string): string {
  const map: Record<string, string> = {
    gym: 'Gym', home: 'Home', yoga: 'Yoga', zumba: 'Zumba',
  }
  return map[m] ?? m ?? '—'
}

function formatRegion(r: string): string {
  const map: Record<string, string> = {
    north_indian: 'North Indian', south_indian: 'South Indian',
    east_indian: 'East Indian', west_indian: 'West Indian', pan_indian: 'Pan Indian',
  }
  return map[r] ?? r ?? '—'
}

function formatLevel(l: string): string {
  const map: Record<string, string> = {
    beginner: 'BEGINNER', intermediate: 'INTERMEDIATE', advanced: 'ADVANCED',
  }
  return map[l] ?? l ?? '—'
}

// ─── Avatar ───────────────────────────────────────────────────────────────────

function UserAvatar({ uri, name, size = 90, onPress }: {
  uri?: string; name?: string; size?: number; onPress: () => void
}) {
  const initials = (name ?? 'U').split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.85} style={{ position: 'relative' }}>
      {uri ? (
        <Image source={{ uri }} style={{ width: size, height: size, borderRadius: size / 2 }} />
      ) : (
        <View style={[avStyles.circle, { width: size, height: size, borderRadius: size / 2 }]}>
          <Text style={[avStyles.initials, { fontSize: 32 }]}>{initials}</Text>
        </View>
      )}
      <View style={avStyles.cameraOverlay}>
        <Ionicons name="camera" size={14} color="#FFF" />
      </View>
    </TouchableOpacity>
  )
}

const avStyles = StyleSheet.create({
  circle: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#2C2C2E' },
  initials: { color: '#FF6B00', fontFamily: 'Poppins_700Bold' },
  cameraOverlay: {
    position: 'absolute', bottom: 0, right: 0,
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: '#FF6B00',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: '#000000'
  },
})

// ─── Bottom Sheet Wrapper ──────────────────────────────────────────────────────

function BottomSheet({ visible, onClose, title, children }: {
  visible: boolean; onClose: () => void; title: string; children: React.ReactNode
}) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={sh.overlay}>
        <View style={sh.box}>
          <View style={sh.headerRow}>
            <Text style={sh.title}>Edit {title}</Text>
            <TouchableOpacity onPress={onClose} style={sh.closeBtn}>
              <Ionicons name="close" size={24} color="#FF6B00" />
            </TouchableOpacity>
          </View>
          {children}
        </View>
      </View>
    </Modal>
  )
}

const sh = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: '#000000AA', justifyContent: 'flex-end' },
  box: { backgroundColor: '#1C1C1E', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingBottom: 40 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  title: { fontSize: 20, fontFamily: 'Poppins_800ExtraBold', color: '#FFFFFF' },
  closeBtn: { padding: 4 },
})

// ─── Chip ─────────────────────────────────────────────────────────────────────

function Chip({ label, selected, onPress, danger }: {
  label: string; selected: boolean; onPress: () => void; danger?: boolean
}) {
  return (
    <TouchableOpacity
      onPress={() => {
        Haptics.selectionAsync()
        onPress()
      }}
      style={[chipSt.chip, selected && { backgroundColor: danger ? '#FF3B30' : '#FF6B00' }]}
      activeOpacity={0.8}
    >
      <Text style={[chipSt.text, selected && { color: '#fff', fontFamily: 'Poppins_700Bold' }]}>{label}</Text>
    </TouchableOpacity>
  )
}

const chipSt = StyleSheet.create({
  chip: { paddingVertical: 10, paddingHorizontal: 16, borderRadius: 20, backgroundColor: '#2C2C2E', margin: 6 },
  text: { color: '#8E8E93', fontFamily: 'Poppins_600SemiBold', fontSize: 13 },
})

// ─── Setting row ──────────────────────────────────────────────────────────────

function SettingRow({ icon, iconName, label, sub, onPress, toggle, value, danger, color }: {
  icon?: string; iconName?: any; label: string; sub?: string; onPress?: () => void
  toggle?: boolean; value?: boolean; danger?: boolean; color: string
}) {
  return (
    <TouchableOpacity
      onPress={() => {
        if (!toggle) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
        onPress?.()
      }}
      style={stRow.row}
      activeOpacity={toggle ? 1 : 0.7}
    >
      <View style={[stRow.iconCircle, { backgroundColor: color + '20' }]}>
        {iconName ? <Ionicons name={iconName} size={18} color={color} /> : <Text style={{fontSize: 16}}>{icon}</Text>}
      </View>
      
      <View style={stRow.middle}>
        <Text style={[stRow.label, danger && { color: '#FF3B30' }]}>{label}</Text>
        {!!sub && <Text style={stRow.sub}>{sub}</Text>}
      </View>
      
      {toggle ? (
        <Switch value={value} onValueChange={(v) => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
          onPress?.()
        }} trackColor={{ true: '#FF6B00' }} />
      ) : !danger ? (
        <Ionicons name="chevron-forward" size={20} color="#48484A" />
      ) : null}
    </TouchableOpacity>
  )
}

const stRow = StyleSheet.create({
  row: { 
    flexDirection: 'row', alignItems: 'center', paddingVertical: 16, paddingHorizontal: 20,
    backgroundColor: '#1C1C1E', borderBottomWidth: 0.5, borderBottomColor: '#2C2C2E'
  },
  iconCircle: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  middle: { flex: 1, marginLeft: 12 },
  label: { fontSize: 15, fontFamily: 'Poppins_500Medium', color: '#FFF' },
  sub: { fontSize: 12, color: '#8E8E93', fontFamily: 'Poppins_400Regular', marginTop: 2 },
})

function SectionHeader({ title }: { title: string }) {
  return (
    <Text style={styles.sectionHeader}>{title}</Text>
  )
}

// ─── Main Screen ──────────────────────────────────────────────────────────────

const GOALS = [
  { k: 'fat_loss', l: '🔥 Fat Loss' }, { k: 'muscle_gain', l: '💪 Muscle Gain' },
  { k: 'recomposition', l: '⚖️ Recomposition' }, { k: 'endurance', l: '🏃 Endurance' },
  { k: 'flexibility', l: '🧘 Flexibility' }, { k: 'general_fitness', l: '🌟 General Fitness' },
]
const DIET_TYPES = [
  { k: 'veg', l: 'Vegetarian 🥗' }, { k: 'non_veg', l: 'Non-Veg 🍗' },
  { k: 'jain', l: 'Jain 🌿' }, { k: 'vegan', l: 'Vegan 🌱' },
]
const REGIONS = [
  { k: 'north_indian', l: 'North Indian' }, { k: 'south_indian', l: 'South Indian' },
  { k: 'east_indian', l: 'East Indian' }, { k: 'west_indian', l: 'West Indian' },
  { k: 'pan_indian', l: 'Pan Indian' },
]
const MODES = [
  { k: 'gym', l: '🏋️ Gym' }, { k: 'home', l: '🏠 Home' },
  { k: 'yoga', l: '🧘 Yoga' }, { k: 'zumba', l: '💃 Zumba' },
]
const DAYS = [1, 2, 3, 4, 5, 6, 7]
const INJURY_PARTS = [
  'Knee Pain', 'Lower Back', 'Shoulder', 'Wrist',
  'Ankle', 'Hip', 'Neck', 'Elbow',
]
const EQUIPMENT_GYM = [
  'Barbell', 'Dumbbells', 'Cable Machine', 'Squat Rack',
  'Bench', 'Resistance Bands', 'Kettlebell', 'Pull-up Bar',
  'Leg Press', 'Smith Machine', 'Cardio Machines', 'Full Gym',
]

export default function ProfileTab() {
  const router = useRouter()
  const user       = useAuthStore((s: any) => s.user)
  const updateUser = useAuthStore((s: any) => s.updateUser)
  const logoutFn   = useAuthStore((s: any) => s.logout)
  const setActivePlan = useWorkoutStore((s: any) => s.setActivePlan)
  const setTodaysWorkout = useWorkoutStore((s: any) => s.setTodaysWorkout)

  // Sheet visibility
  const [showGoals,    setShowGoals]    = useState(false)
  const [showDiet,     setShowDiet]     = useState(false)
  const [showTraining, setShowTraining] = useState(false)
  const [showInjuries, setShowInjuries] = useState(false)

  // Goals
  const [selectedGoal, setSelectedGoal] = useState(user?.fitnessGoal ?? '')
  const [savingGoal, setSavingGoal] = useState(false)

  // Diet
  const [selectedDiet,   setSelectedDiet]   = useState(user?.dietType ?? '')
  const [selectedRegion, setSelectedRegion] = useState(user?.region   ?? '')
  const [savingDiet, setSavingDiet] = useState(false)

  // Training
  const [selectedMode,  setSelectedMode]  = useState(user?.workoutMode ?? 'gym')
  const [selectedDays,  setSelectedDays]  = useState<number>(user?.weeklyWorkoutDays ?? 3)
  const [selectedEquip, setSelectedEquip] = useState<string[]>(user?.availableEquipment ?? [])
  const [savingTraining, setSavingTraining] = useState(false)

  // Injuries
  const [selectedInjuries, setSelectedInjuries] = useState<string[]>(
    (user?.injuries ?? []).map((i: any) => i.bodyPart ?? i)
  )
  const [savingInjuries, setSavingInjuries] = useState(false)

  // Notifications
  const [notifEnabled, setNotifEnabled] = useState(user?.notificationsEnabled ?? false)

  // Avatar upload
  const [uploadingAvatar, setUploadingAvatar] = useState(false)

  // ── Derived ─────────────────────────────────────────────────────────────────
  const totalWorkouts = user?.totalWorkouts ?? 0
  const streak        = user?.currentStreak ?? 0
  const points        = user?.points        ?? 0
  const injuries      = user?.injuries      ?? []

  // ── Avatar action sheet ──────────────────────────────────────────────────────
  const handleAvatarPress = useCallback(() => {
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        { options: ['Cancel', '📷 Take Photo', '🖼️ Choose from Gallery'], cancelButtonIndex: 0 },
        (idx) => { if (idx === 1) handleTakePhoto(); if (idx === 2) handlePickGallery() }
      )
    } else {
      Alert.alert('Update Photo', '', [
        { text: '📷 Take Photo',          onPress: handleTakePhoto },
        { text: '🖼️ Choose from Gallery', onPress: handlePickGallery },
        { text: 'Cancel', style: 'cancel' },
      ])
    }
  }, [])

  const uploadAvatar = async (uri: string) => {
    setUploadingAvatar(true)
    try {
      const response = await fetch(uri)
      const blob = await response.blob()
      const reader = new FileReader()
      const base64 = await new Promise<string>((resolve, reject) => {
        reader.onload = () => resolve(reader.result as string)
        reader.onerror = reject
        reader.readAsDataURL(blob)
      })
      const res = await api.post('/user/avatar', { image: base64 }) as any
      const avatarUrl = res?.avatar ?? res?.user?.avatar ?? res?.avatarUrl
      if (avatarUrl) updateUser({ avatar: avatarUrl })
    } catch {
      Alert.alert('Upload failed', 'Could not upload photo. Please try again.')
    } finally {
      setUploadingAvatar(false)
    }
  }

  const handleTakePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync()
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Camera permission is required to take a photo.')
      return
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    })
    if (!result.canceled && result.assets[0]?.uri) {
      await uploadAvatar(result.assets[0].uri)
    }
  }

  const handlePickGallery = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync()
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Gallery permission is required to choose a photo.')
      return
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    })
    if (!result.canceled && result.assets[0]?.uri) {
      await uploadAvatar(result.assets[0].uri)
    }
  }

  // ── Save helpers ─────────────────────────────────────────────────────────────

  const saveGoal = async () => {
    setSavingGoal(true)
    try {
      await api.put('/user/profile', { fitnessGoal: selectedGoal })
      updateUser({ fitnessGoal: selectedGoal })
      setShowGoals(false)
      Toast.show({ type: 'success', text1: 'Goals Updated 🎯', text2: 'Your fitness goal has been saved.' })
    } catch (e: any) { Alert.alert('Error', e?.message ?? 'Failed to save') }
    finally { setSavingGoal(false) }
  }

  const saveDiet = async () => {
    setSavingDiet(true)
    try {
      await api.put('/user/diet-preferences', { dietType: selectedDiet, region: selectedRegion })
      updateUser({ dietType: selectedDiet, region: selectedRegion })
      setShowDiet(false)
      Toast.show({ type: 'success', text1: 'Diet Updated 🥗', text2: 'Your diet preferences have been saved.' })
    } catch (e: any) { Alert.alert('Error', e?.message ?? 'Failed to save') }
    finally { setSavingDiet(false) }
  }

  const saveTraining = async () => {
    setSavingTraining(true)
    try {
      const res = await api.put('/user/profile', {
        workoutMode: selectedMode, weeklyWorkoutDays: selectedDays,
        availableEquipment: selectedEquip,
      }) as any
      updateUser(res?.user ?? { workoutMode: selectedMode, weeklyWorkoutDays: selectedDays, availableEquipment: selectedEquip })
      setActivePlan(null)
      setTodaysWorkout(null)
      setShowTraining(false)
      Toast.show({ type: 'success', text1: 'Training Updated 🏋️', text2: 'Your training preferences have been saved.' })
    } catch (e: any) { Alert.alert('Error', e?.message ?? 'Failed to save') }
    finally { setSavingTraining(false) }
  }

  const saveInjuries = async () => {
    setSavingInjuries(true)
    try {
      const payload = selectedInjuries.map((b) => ({ bodyPart: b, severity: 'mild' }))
      await api.put('/user/injuries', { injuries: payload })
      updateUser({ injuries: payload })
      setShowInjuries(false)
      Toast.show({ type: 'success', text1: 'Injuries Updated 🏥', text2: 'Your injury profile has been updated.' })
    } catch (e: any) { Alert.alert('Error', e?.message ?? 'Failed to save') }
    finally { setSavingInjuries(false) }
  }

  const toggleNotifications = async (val: boolean) => {
    setNotifEnabled(val)
    try {
      await api.put('/user/profile', { notificationsEnabled: val })
      updateUser({ notificationsEnabled: val })
    } catch { setNotifEnabled(!val) }
  }

  const handleSignOut = () => {
    Alert.alert('Sign Out?', "You'll need to sign in again", [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: async () => {
        await logoutFn()
        router.replace('/(auth)' as any)
      }}
    ])
  }

  // ── Render ───────────────────────────────────────────────────────────────────
  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar style="light" backgroundColor="#1C1C1E" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>

        {/* ── HEADER SECTION ── */}
        <LinearGradient colors={['#1C1C1E', '#000000']} style={styles.headerGradient}>
          <View style={styles.headerCenter}>
            <View style={{ position: 'relative' }}>
              <UserAvatar uri={user?.avatar} name={user?.name} size={90} onPress={handleAvatarPress} />
              {uploadingAvatar && (
                <View style={styles.avatarOverlay}>
                  <ActivityIndicator color="#FF6B00" />
                </View>
              )}
            </View>

            <Text style={styles.userName}>{user?.name ?? 'User'}</Text>
            <Text style={styles.userEmail}>{user?.email ?? ''}</Text>

            {/* Badges Row */}
            <View style={styles.badgeRow}>
              {(user?.workoutMode ?? user?.primaryMode) && (
                <View style={[styles.badge, { backgroundColor: '#FF6B0020', borderColor: '#FF6B0040' }]}>
                  <Text style={[styles.badgeText, { color: '#FF6B00' }]}>
                    {formatMode(user.workoutMode ?? user.primaryMode).toUpperCase()}
                  </Text>
                </View>
              )}
              {user?.fitnessGoal && (
                <View style={[styles.badge, { backgroundColor: '#34C75920', borderColor: '#34C75940' }]}>
                  <Text style={[styles.badgeText, { color: '#34C759' }]}>
                    {formatGoal(user.fitnessGoal).toUpperCase()}
                  </Text>
                </View>
              )}
              {user?.experienceLevel && (
                <View style={[styles.badge, { backgroundColor: '#0A84FF20', borderColor: '#0A84FF40' }]}>
                  <Text style={[styles.badgeText, { color: '#0A84FF' }]}>
                    ⚡ {formatLevel(user.experienceLevel)}
                  </Text>
                </View>
              )}
            </View>
          </View>
        </LinearGradient>

        {/* ── STATS ROW ── */}
        <View style={styles.statsRow}>
          {[
            { val: totalWorkouts, label: 'Workouts' },
            { val: streak, label: 'Day Streak' },
            { val: points, label: 'Points' },
          ].map(({ val, label }) => (
            <View key={label} style={styles.statCard}>
              <Text style={styles.statVal}>{val}</Text>
              <Text style={styles.statLabel}>{label}</Text>
            </View>
          ))}
        </View>

        {/* ── SETTINGS LIST ── */}
        
        <SectionHeader title="Fitness" />
        <SettingRow
          iconName="flash" label="Fitness Goals" color="#FF6B00"
          sub={user?.fitnessGoal ? formatGoal(user.fitnessGoal) : undefined}
          onPress={() => { setSelectedGoal(user?.fitnessGoal ?? ''); setShowGoals(true) }}
        />
        <SettingRow
          iconName="nutrition" label="Diet Preferences" color="#0A84FF"
          sub={user?.dietType ? `${formatDietType(user.dietType)} · ${formatRegion(user.region ?? '')}` : undefined}
          onPress={() => { setSelectedDiet(user?.dietType ?? ''); setSelectedRegion(user?.region ?? ''); setShowDiet(true) }}
        />
        <SettingRow
          iconName="barbell" label="Training Setup" color="#34C759"
          sub={user?.workoutMode ? `${formatMode(user.workoutMode ?? user.primaryMode)} · ${user.weeklyWorkoutDays ?? '?'}x/week` : undefined}
          onPress={() => {
            setSelectedMode(user?.workoutMode ?? 'gym')
            setSelectedDays(user?.weeklyWorkoutDays ?? 3)
            setSelectedEquip(user?.availableEquipment ?? [])
            setShowTraining(true)
          }}
        />
        <SettingRow
          iconName="medkit" label="Injuries" color="#FF3B30"
          sub={injuries.length > 0 ? `${injuries.length} noted` : 'None ✓'}
          onPress={() => {
            setSelectedInjuries((user?.injuries ?? []).map((i: any) => i.bodyPart ?? i))
            setShowInjuries(true)
          }}
        />

        <SectionHeader title="Tools" />
        <SettingRow iconName="bar-chart" label="Weekly Review" color="#FF6B00" onPress={() => router.push('/review' as any)} />
        <SettingRow iconName="hardware-chip" label="AI Chat Trainer" color="#FF6B00" onPress={() => router.push('/chat/trainer' as any)} />

        <SectionHeader title="Account" />
        <SettingRow
          iconName="notifications" label="Notifications" color="#BF5AF2"
          toggle value={notifEnabled}
          onPress={() => toggleNotifications(!notifEnabled)}
        />
        <SettingRow
          iconName="lock-closed" label="Change Password" color="#BF5AF2"
          onPress={() => router.push('/change-password' as any)}
        />
        
        {/* Sign out */}
        <SettingRow
          iconName="log-out" label="Sign Out" color="#FF3B30" danger
          onPress={handleSignOut}
        />

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* ── Modals ── */}
      <BottomSheet visible={showGoals} onClose={() => setShowGoals(false)} title="Goals">
        <View style={styles.chipWrap}>
          {GOALS.map((g) => (
            <Chip key={g.k} label={g.l} selected={selectedGoal === g.k} onPress={() => setSelectedGoal(g.k)} />
          ))}
        </View>
        <TouchableOpacity style={styles.saveBtn} onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
          saveGoal()
        }} disabled={savingGoal}>
          {savingGoal ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveBtnText}>Save Changes</Text>}
        </TouchableOpacity>
      </BottomSheet>

      <BottomSheet visible={showDiet} onClose={() => setShowDiet(false)} title="Diet">
        <Text style={styles.fieldLabel}>Diet Type</Text>
        <View style={styles.chipWrap}>
          {DIET_TYPES.map((d) => (
            <Chip key={d.k} label={d.l} selected={selectedDiet === d.k} onPress={() => setSelectedDiet(d.k)} />
          ))}
        </View>
        <Text style={[styles.fieldLabel, { marginTop: 16 }]}>Region</Text>
        <View style={styles.chipWrap}>
          {REGIONS.map((r) => (
            <Chip key={r.k} label={r.l} selected={selectedRegion === r.k} onPress={() => setSelectedRegion(r.k)} />
          ))}
        </View>
        <TouchableOpacity style={styles.saveBtn} onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
          saveDiet()
        }} disabled={savingDiet}>
          {savingDiet ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveBtnText}>Save Changes</Text>}
        </TouchableOpacity>
      </BottomSheet>

      <BottomSheet visible={showTraining} onClose={() => setShowTraining(false)} title="Training">
        <Text style={styles.fieldLabel}>Primary Mode</Text>
        <View style={styles.chipWrap}>
          {MODES.map((m) => (
            <Chip key={m.k} label={m.l} selected={selectedMode === m.k} onPress={() => setSelectedMode(m.k)} />
          ))}
        </View>
        <Text style={[styles.fieldLabel, { marginTop: 16 }]}>Days per Week</Text>
        <View style={styles.daysRow}>
          {DAYS.map((d) => (
            <TouchableOpacity
              key={d}
              style={[styles.dayCell, selectedDays === d && { backgroundColor: '#FF6B00' }]}
              onPress={() => setSelectedDays(d)}
            >
              <Text style={[styles.dayCellText, selectedDays === d && { color: '#fff' }]}>{d}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <Text style={[styles.fieldLabel, { marginTop: 16 }]}>Equipment</Text>
        <View style={styles.chipWrap}>
          {EQUIPMENT_GYM.map((e) => (
            <Chip
              key={e} label={e}
              selected={selectedEquip.includes(e)}
              onPress={() => setSelectedEquip((prev) =>
                prev.includes(e) ? prev.filter((x) => x !== e) : [...prev, e]
              )}
            />
          ))}
        </View>
        <TouchableOpacity style={styles.saveBtn} onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
          saveTraining()
        }} disabled={savingTraining}>
          {savingTraining ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveBtnText}>Save Changes</Text>}
        </TouchableOpacity>
      </BottomSheet>

      <BottomSheet visible={showInjuries} onClose={() => setShowInjuries(false)} title="Injuries">
        <Text style={styles.fieldLabel}>Select affected areas</Text>
        <View style={styles.chipWrap}>
          {INJURY_PARTS.map((p) => (
            <Chip
              key={p} label={p} danger
              selected={selectedInjuries.includes(p)}
              onPress={() => setSelectedInjuries((prev) =>
                prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]
              )}
            />
          ))}
        </View>
        <TouchableOpacity style={styles.saveBtn} onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
          saveInjuries()
        }} disabled={savingInjuries}>
          {savingInjuries ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveBtnText}>Save Changes</Text>}
        </TouchableOpacity>
      </BottomSheet>
    </SafeAreaView>
  )
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000000' },
  scrollContent: { paddingBottom: 40 },

  // Header
  headerGradient: { paddingTop: 60, paddingBottom: 24, paddingHorizontal: 20 },
  headerCenter: { alignItems: 'center' },
  avatarOverlay: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    borderRadius: 45, backgroundColor: '#000000AA', alignItems: 'center', justifyContent: 'center',
  },
  userName:  { fontFamily: 'Poppins_700Bold', fontSize: 22, color: '#FFFFFF', marginTop: 16 },
  userEmail: { fontFamily: 'Poppins_400Regular', fontSize: 13, color: '#8E8E93', marginTop: 2 },
  
  badgeRow:  { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginTop: 12 },
  badge:     { borderRadius: 12, paddingHorizontal: 12, paddingVertical: 6, borderWidth: 1 },
  badgeText: { fontFamily: 'Poppins_700Bold', fontSize: 11, letterSpacing: 0.5 },

  // Stats
  statsRow: { flexDirection: 'row', gap: 12, marginHorizontal: 20, marginVertical: 24 },
  statCard: {
    flex: 1, backgroundColor: '#1C1C1E', borderRadius: 16,
    padding: 14, alignItems: 'center',
  },
  statVal:  { fontFamily: 'Poppins_800ExtraBold', fontSize: 22, color: '#FF6B00' },
  statLabel: { fontFamily: 'Poppins_400Regular', fontSize: 11, color: '#8E8E93', marginTop: 4, textAlign: 'center' },

  // Sections
  sectionHeader: { 
    fontFamily: 'Poppins_600SemiBold', fontSize: 11, color: '#8E8E93', 
    letterSpacing: 1, textTransform: 'uppercase', 
    paddingHorizontal: 20, paddingVertical: 8, marginTop: 8 
  },

  // Sheet internals
  fieldLabel: { fontFamily: 'Poppins_600SemiBold', fontSize: 13, color: '#8E8E93', marginBottom: 12 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 8, marginLeft: -6 },
  daysRow: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  dayCell: {
    width: 40, height: 40, borderRadius: 12,
    backgroundColor: '#2C2C2E', alignItems: 'center', justifyContent: 'center',
  },
  dayCellText: { color: '#8E8E93', fontFamily: 'Poppins_700Bold', fontSize: 15 },
  saveBtn: {
    backgroundColor: '#FF6B00', borderRadius: 14, paddingVertical: 16, alignItems: 'center', marginTop: 24
  },
  saveBtnText: { color: '#fff', fontFamily: 'Poppins_700Bold', fontSize: 15 },
})
