import React, { useRef, useState, useEffect } from 'react'
import { View, Text, StyleSheet, TouchableOpacity, ImageBackground, Animated } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import Badge, { BadgeColor } from './Badge'
import { imageService } from '../../services/imageService'

interface WorkoutPhotoCardProps {
  focus: string
  mode: string
  title: string
  subtitle?: string
  badge?: string // difficulty level
  duration?: number
  calories?: number
  muscleGroups?: string[]
  onPress: () => void
}

export default function WorkoutPhotoCard({
  focus,
  mode,
  title,
  subtitle,
  badge,
  duration,
  calories,
  muscleGroups,
  onPress,
}: WorkoutPhotoCardProps) {
  const [imageUrl, setImageUrl] = useState('')
  const scaleAnim = useRef(new Animated.Value(1)).current

  useEffect(() => {
    let isMounted = true
    imageService.getWorkoutImage(focus, mode).then(url => {
      if (isMounted) setImageUrl(url)
    })
    return () => { isMounted = false }
  }, [focus, mode])

  const onPressIn = () => {
    Animated.spring(scaleAnim, { toValue: 0.98, useNativeDriver: true }).start()
  }
  const onPressOut = () => {
    Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true }).start()
  }

  const fallbackUrl = 'https://images.pexels.com/photos/841130/pexels-photo-841130.jpeg?w=800'

  return (
    <TouchableOpacity activeOpacity={0.9} onPress={onPress} onPressIn={onPressIn} onPressOut={onPressOut}>
      <Animated.View style={[styles.container, { transform: [{ scale: scaleAnim }] }]}>
        <ImageBackground source={{ uri: imageUrl || fallbackUrl }} style={styles.imageBackground} resizeMode="cover">
          <LinearGradient
            colors={['transparent', '#000000CC', '#000000']}
            locations={[0, 0.6, 1]}
            style={styles.gradient}
          />

          <View style={styles.playButton}>
            <View style={styles.playIcon} />
          </View>

          <View style={styles.content}>
            {badge && (
              <View style={styles.badgeContainer}>
                <Badge label={badge} color="orange" />
              </View>
            )}
            
            <Text style={styles.title} numberOfLines={1}>{title}</Text>
            
            {subtitle && (
              <Text style={styles.subtitle} numberOfLines={1}>{subtitle}</Text>
            )}

            <View style={styles.statsRow}>
              {duration ? <Text style={styles.statText}>⏱ {duration}min</Text> : null}
              {calories ? <Text style={styles.statText}>🔥 {calories}cal</Text> : null}
              {muscleGroups && muscleGroups.length > 0 ? (
                <Text style={styles.statText} numberOfLines={1}>💪 {muscleGroups.join(', ')}</Text>
              ) : null}
            </View>
          </View>
        </ImageBackground>
      </Animated.View>
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 20,
    overflow: 'hidden',
    height: 200,
    width: '100%',
    backgroundColor: '#1C1C1E',
  },
  imageBackground: {
    width: '100%',
    height: '100%',
    justifyContent: 'flex-end',
  },
  gradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '60%',
  },
  playButton: {
    position: 'absolute',
    top: 16,
    right: 16,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FF6B00',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  playIcon: {
    width: 0,
    height: 0,
    backgroundColor: 'transparent',
    borderStyle: 'solid',
    borderLeftWidth: 12,
    borderRightWidth: 0,
    borderBottomWidth: 7,
    borderTopWidth: 7,
    borderLeftColor: '#FFF',
    borderRightColor: 'transparent',
    borderBottomColor: 'transparent',
    borderTopColor: 'transparent',
    marginLeft: 4, // centering correction
  },
  content: {
    padding: 16,
    paddingBottom: 16,
  },
  badgeContainer: {
    marginBottom: 8,
  },
  title: {
    fontFamily: 'Poppins_700Bold',
    fontSize: 20,
    color: '#FFFFFF',
    marginBottom: 4,
  },
  subtitle: {
    fontFamily: 'Poppins_400Regular',
    fontSize: 13,
    color: '#8E8E93',
    marginBottom: 8,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12, // gap is supported in React Native for modern versions
  },
  statText: {
    fontFamily: 'Poppins_500Medium',
    fontSize: 12,
    color: '#EBEBF5',
  },
})
