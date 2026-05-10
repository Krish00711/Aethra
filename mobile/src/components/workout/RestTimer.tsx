import React, { useEffect, useRef, useState } from 'react'
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native'
import Svg, { Circle } from 'react-native-svg'

interface RestTimerProps {
  totalSeconds: number
  onComplete: () => void
  onSkip: () => void
}

export default function RestTimer({
  totalSeconds,
  onComplete,
  onSkip,
}: RestTimerProps) {
  const [remaining, setRemaining] = useState(totalSeconds)
  const intervalRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    intervalRef.current = setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          if (intervalRef.current) clearInterval(intervalRef.current)
          onComplete()
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [onComplete])

  const percentage = (remaining / totalSeconds) * 100
  const circumference = 2 * Math.PI * 45
  const strokeDashoffset = circumference - (percentage / 100) * circumference

  const minutes = Math.floor(remaining / 60)
  const seconds = remaining % 60

  return (
    <View style={styles.container}>
      <View style={styles.timerContainer}>
        <Svg width={120} height={120} viewBox="0 0 120 120">
          {/* Background Circle */}
          <Circle
            cx="60"
            cy="60"
            r="45"
            stroke="#e0e0e0"
            strokeWidth="4"
            fill="none"
          />
          {/* Progress Circle */}
          <Circle
            cx="60"
            cy="60"
            r="45"
            stroke="#4facfe"
            strokeWidth="4"
            fill="none"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
          />
        </Svg>

        {/* Timer Text */}
        <View style={styles.timerText}>
          <Text style={styles.timeValue}>
            {minutes}:{seconds.toString().padStart(2, '0')}
          </Text>
        </View>
      </View>

      <Text style={styles.label}>Rest Time</Text>

      <TouchableOpacity style={styles.skipButton} onPress={onSkip}>
        <Text style={styles.skipButtonText}>SKIP REST</Text>
      </TouchableOpacity>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  timerContainer: {
    position: 'relative',
    width: 120,
    height: 120,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  timerText: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  timeValue: {
    fontSize: 32,
    fontWeight: '700',
    color: '#000',
  },
  label: {
    fontSize: 12,
    color: '#666',
    marginBottom: 16,
  },
  skipButton: {
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#4facfe',
    borderRadius: 6,
  },
  skipButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4facfe',
  },
})
