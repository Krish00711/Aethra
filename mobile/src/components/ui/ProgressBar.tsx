import React, { useEffect, useRef } from 'react'
import { View, StyleSheet, Animated, StyleProp, ViewStyle } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'

interface ProgressBarProps {
  progress: number // 0 to 1
  style?: StyleProp<ViewStyle>
}

export default function ProgressBar({ progress, style }: ProgressBarProps) {
  const animatedWidth = useRef(new Animated.Value(0)).current

  useEffect(() => {
    Animated.timing(animatedWidth, {
      toValue: Math.min(Math.max(progress, 0), 1) * 100, // percentage 0-100
      duration: 600,
      useNativeDriver: false, // Cannot use native driver for width
    }).start()
  }, [progress])

  return (
    <View style={[styles.track, style]}>
      <Animated.View
        style={[
          styles.fillContainer,
          {
            width: animatedWidth.interpolate({
              inputRange: [0, 100],
              outputRange: ['0%', '100%'],
            }),
          },
        ]}
      >
        <LinearGradient
          colors={['#FF6B00', '#FF8C33']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
    </View>
  )
}

const styles = StyleSheet.create({
  track: {
    height: 6,
    backgroundColor: '#2C2C2E',
    borderRadius: 3,
    overflow: 'hidden',
    width: '100%',
  },
  fillContainer: {
    height: '100%',
    borderRadius: 3,
    overflow: 'hidden',
  },
})
