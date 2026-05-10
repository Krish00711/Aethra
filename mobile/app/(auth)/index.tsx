import React, { useState, useRef, useEffect } from 'react'
import { View, Text, StyleSheet, Image, Animated, Dimensions, FlatList, TouchableOpacity } from 'react-native'
import { useRouter } from 'expo-router'
import { LinearGradient } from 'expo-linear-gradient'
import Button from '../../src/components/ui/Button'
import { typography } from '../../src/theme/typography'

const { width, height } = Dimensions.get('window')

const SLIDES = [
  {
    id: '1',
    title: 'Train Your Way',
    subtitle: 'Gym, Home, Yoga or Zumba —\nAI builds your perfect plan.',
    illustration: () => (
      <View style={{ alignItems: 'center', justifyContent: 'center' }}>
        <Image source={require('../../assets/logo.png')} style={{ width: 120, height: 120, marginBottom: 30 }} resizeMode="contain" />
        <View style={{ flexDirection: 'row', gap: 20 }}>
          {['🏋️', '🧘', '💃', '🏠'].map((icon, i) => (
            <View key={i} style={styles.iconCircle}>
              <View style={styles.orangeGlow} />
              <Text style={{ fontSize: 24 }}>{icon}</Text>
            </View>
          ))}
        </View>
      </View>
    ),
  },
  {
    id: '2',
    title: 'Eat Smart,\nEat Indian',
    subtitle: 'Dal, roti, rice — real Indian meals\nwithin your budget.',
    illustration: () => (
      <View style={{ alignItems: 'center', justifyContent: 'center', height: 200 }}>
        <View style={styles.foodCircleContainer}>
           <Text style={[styles.foodEmoji, { transform: [{ translateY: -40 }] }]}>🍛</Text>
           <Text style={[styles.foodEmoji, { transform: [{ translateX: 40 }, { translateY: -10 }] }]}>🫓</Text>
           <Text style={[styles.foodEmoji, { transform: [{ translateX: 25 }, { translateY: 35 }] }]}>🥗</Text>
           <Text style={[styles.foodEmoji, { transform: [{ translateX: -25 }, { translateY: 35 }] }]}>🍚</Text>
           <Text style={[styles.foodEmoji, { transform: [{ translateX: -40 }, { translateY: -10 }] }]}>🥣</Text>
        </View>
      </View>
    ),
  },
  {
    id: '3',
    title: 'Watch Yourself\nTransform',
    subtitle: 'AI tracks every rep, every meal,\npredicts your progress.',
    illustration: () => (
      <View style={{ justifyContent: 'center', height: 200, flexDirection: 'row', alignItems: 'flex-end', gap: 10 }}>
        <View style={[styles.chartBar, { height: 40 }]} />
        <View style={[styles.chartBar, { height: 70 }]} />
        <View style={[styles.chartBar, { height: 100 }]} />
        <View style={[styles.chartBar, { height: 140, backgroundColor: '#FF6B00' }]} />
      </View>
    ),
  },
]

export default function AuthIndex() {
  const router = useRouter()
  const [showSplash, setShowSplash] = useState(true)
  const [introSeen, setIntroSeen] = useState(false)
  const splashScale = useRef(new Animated.Value(0.8)).current
  const splashOpacity = useRef(new Animated.Value(0)).current
  
  const [currentIndex, setCurrentIndex] = useState(0)
  const flatListRef = useRef<FlatList>(null)

  useEffect(() => {
    Animated.parallel([
      Animated.timing(splashScale, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(splashOpacity, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      })
    ]).start()

    const timer = setTimeout(() => {
      setShowSplash(false)
    }, 2000)

    return () => clearTimeout(timer)
  }, [])

  const handleScroll = (event: any) => {
    const x = event.nativeEvent.contentOffset.x
    setCurrentIndex(Math.round(x / width))
  }

  const renderSlide = ({ item, index }: { item: typeof SLIDES[0], index: number }) => {
    return (
      <View style={{ width, height: '100%' }}>
        <LinearGradient colors={['#0D0D0D', '#000000']} style={StyleSheet.absoluteFill} />
        
        <View style={styles.topIllustration}>
          {item.illustration()}
        </View>

        <View style={styles.bottomContent}>
          <Text style={styles.slideLabel}>0{index + 1} / 03</Text>
          <Text style={styles.slideTitle}>{item.title}</Text>
          {index === 0 && <View style={styles.accentLine} />}
          <Text style={styles.slideSubtitle}>{item.subtitle}</Text>
          
          {index === 2 && (
            <View style={styles.buttonContainer}>
              <Button 
                title="Get Started" 
                variant="primary" 
                fullWidth 
                onPress={() => router.push('/(auth)/register')} 
                style={{ marginBottom: 12 }}
              />
              <Button 
                title="I have an account → Sign In" 
                variant="ghost" 
                fullWidth 
                onPress={() => router.push('/(auth)/login')} 
              />
            </View>
          )}
        </View>
      </View>
    )
  }

  if (showSplash) {
    return (
      <View style={styles.splashContainer}>
        <Animated.View style={{ transform: [{ scale: splashScale }], opacity: splashOpacity, alignItems: 'center' }}>
          <Image source={require('../../assets/logo.png')} style={styles.logo} resizeMode="contain" />
          <Text style={styles.aethraText}>AETHRA</Text>
          <Text style={styles.tagline}>YOUR FITNESS OS</Text>
        </Animated.View>
      </View>
    )
  }

  if (introSeen) {
    return (
      <View style={styles.choiceContainer}>
        <LinearGradient colors={['#0D0D0D', '#000000']} style={StyleSheet.absoluteFill} />
        <View style={styles.choiceGlow} />
        <Image source={require('../../assets/logo.png')} style={{ width: 100, height: 100, marginBottom: 24, zIndex: 1 }} resizeMode="contain" />
        <Text style={[typography.h2, { marginBottom: 32, zIndex: 1 }]}>Welcome to Aethra</Text>
        <Button title="Get Started" variant="primary" fullWidth onPress={() => router.push('/(auth)/register')} style={{ marginBottom: 16, width: '80%', zIndex: 1 }} />
        <Button title="Sign In" variant="ghost" fullWidth onPress={() => router.push('/(auth)/login')} style={{ width: '80%', zIndex: 1 }} />
      </View>
    )
  }

  return (
    <View style={styles.container}>
      <FlatList
        ref={flatListRef}
        data={SLIDES}
        renderItem={renderSlide}
        keyExtractor={item => item.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        bounces={false}
      />
      
      {/* Skip Button */}
      {currentIndex < 2 && (
        <TouchableOpacity 
          style={styles.skipButton}
          onPress={() => flatListRef.current?.scrollToIndex({ index: 2, animated: true })}
        >
          <Text style={styles.skipText}>Skip</Text>
        </TouchableOpacity>
      )}

      {/* Dots */}
      <View style={styles.dotsContainer}>
        {SLIDES.map((_, i) => (
          <View 
            key={i} 
            style={[
              styles.dot, 
              currentIndex === i ? styles.dotActive : styles.dotInactive
            ]} 
          />
        ))}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  splashContainer: {
    flex: 1,
    backgroundColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: 160,
    height: 160,
    marginBottom: 20,
  },
  aethraText: {
    fontFamily: typography.displayLarge.fontFamily,
    fontSize: 42,
    color: '#FFFFFF',
    letterSpacing: 8,
    marginBottom: 8,
  },
  tagline: {
    fontFamily: typography.bodyMedium.fontFamily,
    fontSize: 13,
    color: '#FF6B00',
    letterSpacing: 4,
  },
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  topIllustration: {
    height: '45%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 40,
  },
  bottomContent: {
    height: '55%',
    padding: 30,
    justifyContent: 'flex-start',
  },
  slideLabel: {
    color: '#FF6B00',
    fontSize: 14,
    fontFamily: typography.label.fontFamily,
    position: 'absolute',
    top: 30,
    right: 30,
  },
  slideTitle: {
    fontFamily: typography.displayMedium.fontFamily,
    fontSize: 34,
    color: '#FFFFFF',
    marginTop: 20,
    marginBottom: 16,
    lineHeight: 40,
  },
  slideSubtitle: {
    fontFamily: typography.body.fontFamily,
    fontSize: 16,
    color: '#8E8E93',
    lineHeight: 24,
  },
  accentLine: {
    width: 40,
    height: 3,
    backgroundColor: '#FF6B00',
    marginBottom: 16,
  },
  buttonContainer: {
    marginTop: 'auto',
    marginBottom: 40,
  },
  dotsContainer: {
    position: 'absolute',
    bottom: 40,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  dot: {
    height: 6,
    borderRadius: 3,
  },
  dotActive: {
    width: 16,
    backgroundColor: '#FF6B00',
  },
  dotInactive: {
    width: 6,
    backgroundColor: '#3A3A3C',
  },
  skipButton: {
    position: 'absolute',
    top: 60,
    right: 30,
  },
  skipText: {
    color: '#8E8E93',
    fontSize: 14,
    fontFamily: typography.bodyMedium.fontFamily,
  },
  iconCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#1C1C1E',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  orangeGlow: {
    position: 'absolute',
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#FF6B00',
    opacity: 0.2,
    transform: [{ scale: 1.5 }],
  },
  foodCircleContainer: {
    position: 'relative',
    width: 120,
    height: 120,
    alignItems: 'center',
    justifyContent: 'center',
  },
  foodEmoji: {
    fontSize: 36,
    position: 'absolute',
  },
  chartBar: {
    width: 30,
    backgroundColor: '#3A3A3C',
    borderRadius: 4,
  },
  choiceContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  choiceGlow: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: '#FF6B00',
    opacity: 0.15,
    top: '30%',
    transform: [{ translateY: -50 }],
  }
})
