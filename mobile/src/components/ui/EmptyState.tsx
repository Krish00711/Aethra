import React from 'react'
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'

interface EmptyStateProps {
  icon: string
  title: string
  subtitle: string
  btnText?: string
  onPressBtn?: () => void
}

export default function EmptyState({ icon, title, subtitle, btnText, onPressBtn }: EmptyStateProps) {
  return (
    <View style={styles.container}>
      <LinearGradient colors={['#FF6B0020', '#FF8C3305']} style={styles.iconCircle}>
        <Text style={styles.icon}>{icon}</Text>
      </LinearGradient>
      
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.subtitle}>{subtitle}</Text>
      
      {btnText && onPressBtn && (
        <TouchableOpacity onPress={onPressBtn} activeOpacity={0.8} style={styles.btnWrap}>
          <LinearGradient colors={['#FF6B00', '#FF8C33']} style={styles.btn}>
            <Text style={styles.btnText}>{btnText}</Text>
          </LinearGradient>
        </TouchableOpacity>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  icon: {
    fontSize: 36,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 20,
    fontFamily: 'Poppins_700Bold',
    marginBottom: 8,
  },
  subtitle: {
    color: '#8E8E93',
    fontSize: 14,
    fontFamily: 'Poppins_400Regular',
    textAlign: 'center',
    maxWidth: 260,
  },
  btnWrap: {
    marginTop: 24,
    width: 200,
  },
  btn: {
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: {
    color: '#FFFFFF',
    fontFamily: 'Poppins_700Bold',
    fontSize: 15,
  },
})
