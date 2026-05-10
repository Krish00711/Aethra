import React from 'react'
import { View, Text, StyleSheet, StyleProp, ViewStyle } from 'react-native'

interface StatCardProps {
  icon: string | React.ReactNode // Emoji or icon component
  value: string | number
  label: string
  trend?: 'up' | 'down'
  style?: StyleProp<ViewStyle>
}

export default function StatCard({ icon, value, label, trend, style }: StatCardProps) {
  return (
    <View style={[styles.card, style]}>
      <View style={styles.header}>
        <Text style={styles.icon}>{icon}</Text>
        {trend && (
          <Text style={[styles.trend, { color: trend === 'up' ? '#34C759' : '#FF3B30' }]}>
            {trend === 'up' ? '↑' : '↓'}
          </Text>
        )}
      </View>
      <View style={styles.footer}>
        <Text style={styles.value}>{value}</Text>
        <Text style={styles.label}>{label}</Text>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#1C1C1E',
    borderRadius: 20,
    padding: 16,
    justifyContent: 'space-between',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  icon: {
    fontSize: 28,
  },
  trend: {
    fontSize: 16,
    fontFamily: 'Poppins_700Bold',
  },
  footer: {
    flexDirection: 'column',
  },
  value: {
    fontFamily: 'Poppins_800ExtraBold',
    fontSize: 28,
    color: '#FFFFFF',
    marginBottom: 2,
  },
  label: {
    fontFamily: 'Poppins_500Medium',
    fontSize: 12,
    color: '#8E8E93',
  },
})
