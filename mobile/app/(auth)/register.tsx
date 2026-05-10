import React, { useState, useRef } from 'react'
import {
  View, Text, StyleSheet, TouchableOpacity, TextInput, ScrollView, Modal,
  KeyboardAvoidingView, Platform, ActivityIndicator, Animated
} from 'react-native'
import { useRouter } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { SafeAreaView } from 'react-native-safe-area-context'
import * as Haptics from 'expo-haptics'
import { Ionicons } from '@expo/vector-icons'
import { LinearGradient } from 'expo-linear-gradient'
import { register as doRegister } from '../../src/services/authService'

function passwordStrength(pw: string) {
  let score = 0
  if (pw.length > 8) score++
  if (/[0-9]/.test(pw)) score++
  if (/[A-Z]/.test(pw)) score++
  if (/[^a-zA-Z0-9]/.test(pw)) score++
  return score
}

function CustomInput({
  label, icon, secureTextEntry, value, onChangeText, placeholder, keyboardType, autoCapitalize
}: any) {
  const [focused, setFocused] = useState(false)
  const [showPassword, setShowPassword] = useState(!secureTextEntry)

  return (
    <View style={styles.inputWrap}>
      <Text style={styles.inputLabel}>{label}</Text>
      <View style={[styles.inputContainer, focused && styles.inputFocused]}>
        <Ionicons name={icon} size={20} color="#48484A" style={styles.inputIcon} />
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="#48484A"
          secureTextEntry={!showPassword}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={styles.textInput}
        />
        {secureTextEntry && (
          <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={{ padding: 4 }}>
            <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color="#48484A" />
          </TouchableOpacity>
        )}
      </View>
    </View>
  )
}

export default function RegisterScreen() {
  const router = useRouter()
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '', gender: 'Other', dob: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  
  const [showDatePicker, setShowDatePicker] = useState(false)
  const currentYear = new Date().getFullYear()
  const [pickerYear, setPickerYear] = useState(2000)
  const [pickerMonth, setPickerMonth] = useState(1)
  const [pickerDay, setPickerDay] = useState(1)
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']

  const scaleAnim = useRef(new Animated.Value(1)).current

  const onPressIn = () => Animated.spring(scaleAnim, { toValue: 0.97, useNativeDriver: true }).start()
  const onPressOut = () => Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true }).start()

  const confirmDate = () => {
    const mm = String(pickerMonth).padStart(2, '0')
    const dd = String(pickerDay).padStart(2, '0')
    setForm(f => ({ ...f, dob: `${pickerYear}-${mm}-${dd}` }))
    setShowDatePicker(false)
  }

  const onChange = (key: string, value: any) => setForm(f => ({ ...f, [key]: value }))

  const onSubmit = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
    setError(null)
    if (!form.name.trim()) return setError('Name is required')
    if (!form.email.trim()) return setError('Email is required')
    if (form.password.length < 6) return setError('Password must be at least 6 characters')
    if (form.password !== form.confirm) return setError('Passwords do not match')

    setLoading(true)
    try {
      const payload: any = {
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        gender: form.gender.toLowerCase(),
      }
      if (form.dob) payload.dateOfBirth = form.dob

      const res = await doRegister(payload)
      if (res?.user) {
        router.replace('/(auth)/onboarding' as any)
      } else {
        setError('Registration failed')
      }
    } catch (e: any) {
      setError(e?.message || 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  const score = passwordStrength(form.password)

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar style="light" backgroundColor="#000000" />
      <KeyboardAvoidingView style={styles.keyboardView} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        
        {/* ── TOP SECTION ── */}
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={24} color="#FFF" />
        </TouchableOpacity>

        <Text style={styles.title}>Create Account</Text>
        <Text style={styles.subtitle}>Start your fitness journey</Text>

        {/* ── FORM ── */}
        <View style={styles.form}>
          <CustomInput
            label="Full Name"
            icon="person-outline"
            placeholder="Enter your name"
            value={form.name}
            onChangeText={(v: any) => onChange('name', v)}
          />

          <CustomInput
            label="Email"
            icon="mail-outline"
            placeholder="Enter your email"
            value={form.email}
            onChangeText={(v: any) => onChange('email', v)}
            keyboardType="email-address"
            autoCapitalize="none"
          />

          <CustomInput
            label="Password"
            icon="lock-closed-outline"
            placeholder="Create a password"
            value={form.password}
            onChangeText={(v: any) => onChange('password', v)}
            secureTextEntry
          />

          {/* Password Strength Bar */}
          {form.password.length > 0 && (
            <View style={styles.strengthContainer}>
              <View style={styles.strengthTrackRow}>
                {[1, 2, 3, 4].map((s) => {
                  let color = '#38383A'
                  if (score >= s) {
                    if (score <= 1) color = '#FF9F0A'
                    else if (score === 2) color = '#FFD60A'
                    else color = '#34C759'
                  }
                  return <View key={s} style={[styles.strengthSegment, { backgroundColor: color }]} />
                })}
              </View>
              {score >= 4 && <Text style={styles.strengthText}>✓ Strong</Text>}
            </View>
          )}

          <CustomInput
            label="Confirm Password"
            icon="lock-closed-outline"
            placeholder="Confirm your password"
            value={form.confirm}
            onChangeText={(v: any) => onChange('confirm', v)}
            secureTextEntry
          />

          <View style={styles.inputWrap}>
            <Text style={styles.inputLabel}>Gender</Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {['Male', 'Female', 'Other'].map((g) => (
                <TouchableOpacity
                  key={g}
                  onPress={() => {
                    Haptics.selectionAsync()
                    onChange('gender', g)
                  }}
                  style={[styles.genderPill, form.gender === g && styles.genderPillSelected]}
                >
                  <Text style={[styles.genderPillText, form.gender === g && { color: '#FFF' }]}>{g}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.inputWrap}>
            <Text style={styles.inputLabel}>Date of Birth</Text>
            <TouchableOpacity style={styles.dobBox} onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
              setShowDatePicker(true)
            }} activeOpacity={0.7}>
              <Ionicons name="calendar-outline" size={20} color="#48484A" style={styles.inputIcon} />
              <Text style={[styles.dobText, form.dob ? { color: '#FFF' } : null]}>
                {form.dob || 'Select your date of birth'}
              </Text>
            </TouchableOpacity>
          </View>

          {error ? (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle" size={18} color="#FF3B30" />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <TouchableOpacity activeOpacity={1} onPress={onSubmit} onPressIn={onPressIn} onPressOut={onPressOut} disabled={loading} style={{ marginTop: 24 }}>
            <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
              <LinearGradient colors={['#FF6B00', '#FF8C33']} style={styles.submitBtn}>
                {loading ? <ActivityIndicator color="#FFF" /> : <Text style={styles.submitBtnText}>Create Account</Text>}
              </LinearGradient>
            </Animated.View>
          </TouchableOpacity>

          <View style={styles.bottomRow}>
            <Text style={styles.helperText}>Already have an account?</Text>
            <TouchableOpacity onPress={() => router.replace('/(auth)/login' as any)}>
              <Text style={styles.linkText}> Sign In</Text>
            </TouchableOpacity>
          </View>
        </View>

      </ScrollView>

      {/* ── DATE PICKER MODAL ── */}
      <Modal visible={showDatePicker} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>Date of Birth</Text>
            
            <Text style={styles.modalSectionLabel}>Year</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
              {Array.from({ length: 60 }, (_, i) => currentYear - 10 - i).map(y => (
                <TouchableOpacity key={y} onPress={() => {
                  Haptics.selectionAsync()
                  setPickerYear(y)
                }} style={[styles.pickerChip, pickerYear === y && styles.pickerChipSelected]}>
                  <Text style={[styles.pickerChipText, pickerYear === y && { color: '#FFF' }]}>{y}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={styles.modalSectionLabel}>Month</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
              {months.map((m, i) => (
                <TouchableOpacity key={m} onPress={() => {
                  Haptics.selectionAsync()
                  setPickerMonth(i + 1)
                }} style={[styles.pickerChip, pickerMonth === i + 1 && styles.pickerChipSelected]}>
                  <Text style={[styles.pickerChipText, pickerMonth === i + 1 && { color: '#FFF' }]}>{m}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={styles.modalSectionLabel}>Day</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 24 }}>
              {Array.from({ length: 31 }, (_, i) => i + 1).map(d => (
                <TouchableOpacity key={d} onPress={() => {
                  Haptics.selectionAsync()
                  setPickerDay(d)
                }} style={[styles.pickerChip, pickerDay === d && styles.pickerChipSelected]}>
                  <Text style={[styles.pickerChipText, pickerDay === d && { color: '#FFF' }]}>{d}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <View style={{ flexDirection: 'row', gap: 12 }}>
              <TouchableOpacity onPress={() => setShowDatePicker(false)} style={[styles.modalBtn, { backgroundColor: '#2C2C2E' }]}>
                <Text style={{ color: '#FFF', fontFamily: 'Poppins_600SemiBold', fontSize: 15 }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={confirmDate} style={[styles.modalBtn, { backgroundColor: '#FF6B00' }]}>
                <Text style={{ color: '#FFF', fontFamily: 'Poppins_700Bold', fontSize: 15 }}>Confirm ✓</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000000' },
  keyboardView: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingTop: 60, paddingBottom: 40 },
  
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#1C1C1E', alignItems: 'center', justifyContent: 'center', marginBottom: 24 },
  title: { color: '#FFF', fontSize: 28, fontFamily: 'Poppins_800ExtraBold' },
  subtitle: { color: '#8E8E93', fontSize: 14, fontFamily: 'Poppins_400Regular', marginTop: 4 },
  
  form: { marginTop: 32 },
  
  inputWrap: { marginBottom: 16 },
  inputLabel: { color: '#8E8E93', fontSize: 13, fontFamily: 'Poppins_500Medium', marginBottom: 6 },
  inputContainer: {
    backgroundColor: '#1C1C1E', borderRadius: 14, flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, borderWidth: 1.5, borderColor: 'transparent'
  },
  inputFocused: { borderColor: '#FF6B00' },
  inputIcon: { marginRight: 12 },
  textInput: { flex: 1, color: '#FFF', fontSize: 15, fontFamily: 'Poppins_400Regular', paddingVertical: 16 },

  strengthContainer: { marginTop: -8, marginBottom: 16 },
  strengthTrackRow: { flexDirection: 'row', gap: 4 },
  strengthSegment: { flex: 1, height: 4, borderRadius: 2, backgroundColor: '#38383A' },
  strengthText: { color: '#34C759', fontSize: 11, fontFamily: 'Poppins_600SemiBold', marginTop: 6, textAlign: 'right' },

  genderPill: { flex: 1, backgroundColor: '#1C1C1E', borderRadius: 12, paddingVertical: 14, alignItems: 'center', borderWidth: 1.5, borderColor: 'transparent' },
  genderPillSelected: { borderColor: '#FF6B00', backgroundColor: '#FF6B0015' },
  genderPillText: { color: '#8E8E93', fontSize: 14, fontFamily: 'Poppins_500Medium' },

  dobBox: { backgroundColor: '#1C1C1E', borderRadius: 14, paddingHorizontal: 16, paddingVertical: 16, flexDirection: 'row', alignItems: 'center' },
  dobText: { color: '#48484A', fontSize: 15, fontFamily: 'Poppins_400Regular' },

  errorBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FF3B3015', borderRadius: 10, padding: 12, marginTop: 8 },
  errorText: { color: '#FF3B30', fontSize: 13, fontFamily: 'Poppins_400Regular', marginLeft: 8 },

  submitBtn: { width: '100%', height: 56, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  submitBtnText: { color: '#FFF', fontSize: 16, fontFamily: 'Poppins_700Bold' },

  bottomRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 24 },
  helperText: { color: '#8E8E93', fontSize: 14, fontFamily: 'Poppins_400Regular' },
  linkText: { color: '#FF6B00', fontSize: 14, fontFamily: 'Poppins_600SemiBold' },

  // Modal
  modalOverlay: { flex: 1, backgroundColor: '#000000CC', justifyContent: 'flex-end' },
  modalSheet: { backgroundColor: '#1C1C1E', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: Platform.OS === 'ios' ? 40 : 20 },
  modalTitle: { color: '#FFF', fontSize: 20, fontFamily: 'Poppins_700Bold', marginBottom: 16 },
  modalSectionLabel: { color: '#8E8E93', fontSize: 13, fontFamily: 'Poppins_600SemiBold', marginBottom: 8 },
  pickerChip: { backgroundColor: '#2C2C2E', borderRadius: 12, paddingVertical: 10, paddingHorizontal: 16, marginRight: 8 },
  pickerChipSelected: { backgroundColor: '#FF6B00' },
  pickerChipText: { color: '#8E8E93', fontSize: 14, fontFamily: 'Poppins_500Medium' },
  modalBtn: { flex: 1, padding: 16, borderRadius: 14, alignItems: 'center' },
})
