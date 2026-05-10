import React, { useEffect, useState } from 'react'
import { Stack, useRouter } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { View, ActivityIndicator, StyleSheet, Text } from 'react-native'
import Toast, { BaseToast, ErrorToast } from 'react-native-toast-message'
import { useAuthStore } from '../src/store'
import authService from '../src/services/authService'
import { setAuthTokens } from '../src/services/api'
import {
  useFonts,
  Poppins_400Regular,
  Poppins_500Medium,
  Poppins_600SemiBold,
  Poppins_700Bold,
  Poppins_800ExtraBold,
  Poppins_900Black,
} from '@expo-google-fonts/poppins'

const toastConfig = {
  success: (props: any) => (
    <BaseToast
      {...props}
      style={{ borderLeftColor: '#34C759', backgroundColor: '#1C1C1E', borderRadius: 12, borderLeftWidth: 4, height: 'auto', paddingVertical: 14, paddingHorizontal: 14 }}
      contentContainerStyle={{ paddingHorizontal: 15 }}
      text1Style={{ fontSize: 15, fontFamily: 'Poppins_600SemiBold', color: '#FFF' }}
      text2Style={{ fontSize: 13, fontFamily: 'Poppins_400Regular', color: '#8E8E93' }}
    />
  ),
  error: (props: any) => (
    <ErrorToast
      {...props}
      style={{ borderLeftColor: '#FF3B30', backgroundColor: '#1C1C1E', borderRadius: 12, borderLeftWidth: 4, height: 'auto', paddingVertical: 14, paddingHorizontal: 14 }}
      contentContainerStyle={{ paddingHorizontal: 15 }}
      text1Style={{ fontSize: 15, fontFamily: 'Poppins_600SemiBold', color: '#FFF' }}
      text2Style={{ fontSize: 13, fontFamily: 'Poppins_400Regular', color: '#8E8E93' }}
    />
  ),
  info: (props: any) => (
    <BaseToast
      {...props}
      style={{ borderLeftColor: '#FF6B00', backgroundColor: '#1C1C1E', borderRadius: 12, borderLeftWidth: 4, height: 'auto', paddingVertical: 14, paddingHorizontal: 14 }}
      contentContainerStyle={{ paddingHorizontal: 15 }}
      text1Style={{ fontSize: 15, fontFamily: 'Poppins_600SemiBold', color: '#FFF' }}
      text2Style={{ fontSize: 13, fontFamily: 'Poppins_400Regular', color: '#8E8E93' }}
    />
  )
}

export default function RootLayout() {
  const [checking, setChecking] = useState(true)
  const router = useRouter()
  const setUser = useAuthStore((s: any) => s.setUser)
  const clearAuth = useAuthStore((s: any) => s.logout)
  const accessToken = useAuthStore((s: any) => s.accessToken)

  const [fontsLoaded] = useFonts({
    Poppins_400Regular,
    Poppins_500Medium,
    Poppins_600SemiBold,
    Poppins_700Bold,
    Poppins_800ExtraBold,
    Poppins_900Black,
  })

  useEffect(() => {
    // Register global navigation callback so api.ts can redirect on 401
    ;(global as any).navigateToLogin = () => {
      try { router.replace('/(auth)' as any) } catch { /* ignore */ }
    }
    return () => { delete (global as any).navigateToLogin }
  }, [router])

  useEffect(() => {
    let mounted = true
    ;(async () => {
      try {
        if (accessToken) {
          try {
            const res = await authService.getMe() as any
            const user = res?.user ?? res?.data?.user ?? res
            if (mounted && user) setUser(user)
          } catch {
            try {
              const refreshed = await authService.refreshToken() as any
              const newToken = refreshed?.accessToken ?? refreshed?.data?.accessToken
              if (newToken) {
                await setAuthTokens(newToken, refreshed?.refreshToken)
                const res2 = await authService.getMe() as any
                const user2 = res2?.user ?? res2?.data?.user ?? res2
                if (mounted && user2) setUser(user2)
              } else {
                if (mounted) clearAuth()
              }
            } catch {
              if (mounted) clearAuth()
            }
          }
        }
      } catch (e) {
        console.warn('auth bootstrap failed', e)
      } finally {
        if (mounted) setChecking(false)
      }
    })()
    return () => { mounted = false }
  }, [])

  if (checking || !fontsLoaded) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color="#FF6B00" />
        <StatusBar style="light" backgroundColor="#111113" />
      </View>
    )
  }

  return (
    <>
      <StatusBar style="light" backgroundColor="#111113" />
      <Stack>
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="workout/active" options={{ headerShown: false }} />
        <Stack.Screen name="workout/complete" options={{ headerShown: false }} />
        <Stack.Screen name="workout/form-check" options={{ headerShown: false }} />
        <Stack.Screen name="workout/gym" options={{ headerShown: false }} />
        <Stack.Screen name="workout/home" options={{ headerShown: false }} />
        <Stack.Screen name="workout/yoga" options={{ headerShown: false }} />
        <Stack.Screen name="workout/zumba" options={{ headerShown: false }} />
        <Stack.Screen name="chat/trainer" options={{ headerShown: false }} />
        <Stack.Screen name="review/weekly" options={{ headerShown: false }} />
        <Stack.Screen name="review/index" options={{ headerShown: false }} />
        <Stack.Screen name="diet/log" options={{ headerShown: false }} />
        <Stack.Screen name="diet/grocery" options={{ headerShown: false }} />
        <Stack.Screen name="habits/tracker" options={{ headerShown: false }} />
      </Stack>
      <Toast config={toastConfig} />
    </>
  )
}

const styles = StyleSheet.create({
  loader: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#111113' },
})

