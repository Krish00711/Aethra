import React, { useEffect, useRef } from 'react'
import { Modal, View, Text, StyleSheet, Animated, TouchableOpacity } from 'react-native'
import Svg, { Circle } from 'react-native-svg'

export type AchievementType = 'workout' | 'streak' | 'pr' | 'diet' | 'weight'

export interface Achievement {
  title: string
  description: string
  icon: string
  type: AchievementType
  value?: string
}

interface Props {
  visible: boolean
  achievement: Achievement | null
  onClose: () => void
  onShare: () => void
}

const TYPE_CONFIG = {
  workout: { glow: '#FF6B00', label: 'WORKOUT' },
  streak: { glow: '#FF3B30', label: 'STREAK' },
  pr: { glow: '#FFD700', label: 'PERSONAL RECORD' },
  diet: { glow: '#34C759', label: 'NUTRITION' },
  weight: { glow: '#0A84FF', label: 'MILESTONE' },
}

export default function AchievementModal({ visible, achievement, onClose, onShare }: Props) {
  const scale = useRef(new Animated.Value(0)).current
  const rotateAnim = useRef(new Animated.Value(0)).current

  useEffect(() => {
    if (visible && achievement) {
      Animated.spring(scale, { toValue: 1, useNativeDriver: true, tension: 50, friction: 6 }).start()
      
      Animated.loop(
        Animated.timing(rotateAnim, {
          toValue: 1, duration: 10000, useNativeDriver: true
        })
      ).start()
    } else {
      scale.setValue(0)
      rotateAnim.setValue(0)
    }
  }, [visible, achievement])

  if (!visible || !achievement) return null

  const config = TYPE_CONFIG[achievement.type] || TYPE_CONFIG.workout

  const spin = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg']
  })

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.container}>
        <View style={styles.content}>
          {/* Animated Badge */}
          <View style={styles.badgeWrapper}>
            <Animated.View style={{ transform: [{ scale }, { rotate: spin }] }}>
              <Svg width={200} height={200} viewBox="0 0 200 200">
                <Circle cx="100" cy="100" r="90" stroke={config.glow} strokeWidth="4" strokeDasharray="10 20" fill="transparent" />
                <Circle cx="100" cy="100" r="80" stroke={config.glow + '80'} strokeWidth="2" strokeDasharray="50 30" fill="transparent" />
              </Svg>
            </Animated.View>
            <Animated.View style={[styles.innerBadge, { backgroundColor: '#1C1C1E', shadowColor: config.glow, transform: [{ scale }] }]}>
              <Text style={{ fontSize: 56 }}>{achievement.icon}</Text>
            </Animated.View>
          </View>

          {/* Type Badge */}
          <View style={[styles.typeBadge, { backgroundColor: config.glow + '20' }]}>
            <Text style={[styles.typeText, { color: config.glow }]}>[{config.label}]</Text>
          </View>

          {/* Text Content */}
          <Text style={styles.title}>New Achievement</Text>
          <Text style={styles.description}>{achievement.description}</Text>
          
          {achievement.value && (
            <Text style={[styles.valueText, { color: config.glow }]}>{achievement.value}</Text>
          )}

          {/* Buttons */}
          <View style={styles.btnRow}>
            <TouchableOpacity style={styles.shareBtn} onPress={onShare}>
              <Text style={styles.shareBtnText}>Share 🎉</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
              <Text style={styles.closeBtnText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000000', justifyContent: 'center' },
  content: { alignItems: 'center', padding: 24 },
  
  badgeWrapper: { width: 200, height: 200, alignItems: 'center', justifyContent: 'center', marginBottom: 24 },
  innerBadge: {
    position: 'absolute', width: 140, height: 140, borderRadius: 70,
    alignItems: 'center', justifyContent: 'center',
    shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.8, shadowRadius: 30, elevation: 15
  },

  typeBadge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, marginBottom: 24 },
  typeText: { fontFamily: 'Poppins_700Bold', fontSize: 13, letterSpacing: 1 },

  title: { fontFamily: 'Poppins_800ExtraBold', fontSize: 32, color: '#FFFFFF', marginBottom: 16, textAlign: 'center' },
  description: { fontFamily: 'Poppins_400Regular', fontSize: 15, color: '#8E8E93', textAlign: 'center', paddingHorizontal: 20, marginBottom: 24, lineHeight: 22 },
  valueText: { fontFamily: 'Poppins_900Black', fontSize: 36, marginBottom: 40, textAlign: 'center' },

  btnRow: { width: '100%', gap: 16 },
  shareBtn: { backgroundColor: '#FFFFFF', paddingVertical: 16, borderRadius: 16, alignItems: 'center' },
  shareBtnText: { fontFamily: 'Poppins_700Bold', fontSize: 16, color: '#000000' },
  closeBtn: { paddingVertical: 16, alignItems: 'center' },
  closeBtnText: { fontFamily: 'Poppins_600SemiBold', fontSize: 15, color: '#8E8E93' }
})
