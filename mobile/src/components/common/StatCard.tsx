import React from 'react'
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native'

interface StatCardProps {
  icon: string
  value: string | number
  label: string
  color?: string
  onPress?: () => void
}

export default function StatCard({
  icon,
  value,
  label,
  color = '#4facfe',
  onPress,
}: StatCardProps) {
  return (
    <TouchableOpacity
      style={styles.container}
      onPress={onPress}
      disabled={!onPress}
      activeOpacity={onPress ? 0.7 : 1}
    >
      <Text style={[styles.icon, { color }]}>{icon}</Text>
      <Text style={styles.value}>{value}</Text>
      <Text style={styles.label}>{label}</Text>
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  icon: {
    fontSize: 24,
    marginBottom: 4,
  },
  value: {
    fontSize: 16,
    fontWeight: '700',
    color: '#000',
    marginBottom: 2,
  },
  label: {
    fontSize: 11,
    color: '#666',
    textAlign: 'center',
  },
})
