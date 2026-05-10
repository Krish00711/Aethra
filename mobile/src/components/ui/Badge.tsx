import React from 'react'
import { View, Text, StyleSheet, StyleProp, ViewStyle } from 'react-native'

export type BadgeColor = 'orange' | 'green' | 'blue' | 'red' | 'gray'

interface BadgeProps {
  label: string
  color?: BadgeColor
  style?: StyleProp<ViewStyle>
}

const colorVariants: Record<BadgeColor, { bg: string; text: string; border?: string }> = {
  orange: { bg: '#FF6B0020', text: '#FF6B00', border: '#FF6B0040' },
  green: { bg: '#34C75920', text: '#34C759' },
  blue: { bg: '#0A84FF20', text: '#0A84FF' },
  red: { bg: '#FF3B3020', text: '#FF3B30' },
  gray: { bg: '#3A3A3C', text: '#8E8E93' },
}

export default function Badge({ label, color = 'gray', style }: BadgeProps) {
  const variant = colorVariants[color]

  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: variant.bg },
        variant.border ? { borderWidth: 1, borderColor: variant.border } : null,
        style,
      ]}
    >
      <Text style={[styles.text, { color: variant.text }]}>{label}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    alignSelf: 'flex-start',
  },
  text: {
    fontFamily: 'Poppins_600SemiBold',
    fontSize: 11,
    textTransform: 'uppercase',
  },
})
