import React, { useState, useRef } from 'react'
import {
  View, Text, StyleSheet, TouchableOpacity, TextInput,
  KeyboardAvoidingView, Platform, ActivityIndicator, Animated, Image
} from 'react-native'
import { useRouter } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { SafeAreaView } from 'react-native-safe-area-context'
import * as Haptics from 'expo-haptics'
import { Ionicons } from '@expo/vector-icons'
import { LinearGradient } from 'expo-linear-gradient'
import { login as doLogin } from '../../src/services/authService'
import { useAuthStore } from '../../src/store'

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

export default function LoginScreen() {
  const router = useRouter()
  const setUser = useAuthStore((s: any) => s.setUser)
  const setLoadingStore = useAuthStore((s: any) => s.setLoading)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const scaleAnim = useRef(new Animated.Value(1)).current

  const onPressIn = () => Animated.spring(scaleAnim, { toValue: 0.97, useNativeDriver: true }).start()
  const onPressOut = () => Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true }).start()

  const onSubmit = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
    setError(null)
    setLoading(true)
    setLoadingStore(true)
    try {
      const res: any = await doLogin(email, password)
      const user = res?.user
      if (user) {
        setUser(user)
        const onboarded = !!user?.isOnboardingComplete
        if (onboarded) router.replace('/(tabs)/home' as any)
        else router.replace('/(auth)/onboarding' as any)
      } else {
        setError('Invalid credentials')
      }
    } catch (e: any) {
      setError(e?.message || 'Login failed')
    } finally {
      setLoading(false)
      setLoadingStore(false)
    }
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar style="light" backgroundColor="#000000" />
      <KeyboardAvoidingView style={styles.keyboardView} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <View style={styles.content}>
        
        {/* ── TOP SECTION ── */}
        <View style={styles.topSection}>
          <Image source={require('../../assets/logo.png')} style={styles.logo} />
          <Text style={styles.brandText}>AETHRA</Text>
        </View>

        {/* ── BELOW LOGO ── */}
        <Text style={styles.title}>Welcome back</Text>
        <Text style={styles.subtitle}>Sign in to continue</Text>

        {/* ── FORM ── */}
        <View style={styles.form}>
          <CustomInput
            label="Email"
            icon="mail-outline"
            placeholder="Enter your email"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
          />

          <CustomInput
            label="Password"
            icon="lock-closed-outline"
            placeholder="Enter your password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />

          {error ? (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle" size={18} color="#FF3B30" />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <TouchableOpacity activeOpacity={1} onPress={onSubmit} onPressIn={onPressIn} onPressOut={onPressOut} disabled={loading} style={{ marginTop: 24 }}>
            <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
              <LinearGradient colors={['#FF6B00', '#FF8C33']} style={styles.submitBtn}>
                {loading ? <ActivityIndicator color="#FFF" /> : <Text style={styles.submitBtnText}>Sign In</Text>}
              </LinearGradient>
            </Animated.View>
          </TouchableOpacity>

          <View style={styles.bottomRow}>
            <Text style={styles.helperText}>Don't have an account?</Text>
            <TouchableOpacity onPress={() => router.push('/(auth)/register' as any)}>
              <Text style={styles.linkText}> Register</Text>
            </TouchableOpacity>
          </View>
        </View>

        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000000' },
  keyboardView: { flex: 1 },
  content: { flex: 1, paddingHorizontal: 20 },
  
  topSection: { alignItems: 'center', paddingTop: 60 },
  logo: { width: 60, height: 60, resizeMode: 'contain' },
  brandText: { color: '#FFF', fontSize: 28, fontFamily: 'Poppins_900Black', letterSpacing: 4, marginTop: 12 },
  
  title: { color: '#FFF', fontSize: 24, fontFamily: 'Poppins_700Bold', textAlign: 'center', marginTop: 32 },
  subtitle: { color: '#8E8E93', fontSize: 14, fontFamily: 'Poppins_400Regular', textAlign: 'center', marginTop: 4 },
  
  form: { marginTop: 40 },
  
  inputWrap: { marginBottom: 16 },
  inputLabel: { color: '#8E8E93', fontSize: 13, fontFamily: 'Poppins_500Medium', marginBottom: 6 },
  inputContainer: {
    backgroundColor: '#1C1C1E', borderRadius: 14, flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, borderWidth: 1.5, borderColor: 'transparent'
  },
  inputFocused: { borderColor: '#FF6B00' },
  inputIcon: { marginRight: 12 },
  textInput: { flex: 1, color: '#FFF', fontSize: 15, fontFamily: 'Poppins_400Regular', paddingVertical: 16 },

  errorBox: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#FF3B3015',
    borderRadius: 10, padding: 12, marginTop: 8
  },
  errorText: { color: '#FF3B30', fontSize: 13, fontFamily: 'Poppins_400Regular', marginLeft: 8 },

  submitBtn: { width: '100%', height: 56, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  submitBtnText: { color: '#FFF', fontSize: 16, fontFamily: 'Poppins_700Bold' },

  bottomRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 24 },
  helperText: { color: '#8E8E93', fontSize: 14, fontFamily: 'Poppins_400Regular' },
  linkText: { color: '#FF6B00', fontSize: 14, fontFamily: 'Poppins_600SemiBold' },
})
