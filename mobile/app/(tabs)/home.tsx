import React, { useEffect, useRef, useState } from 'react'
import { View, Text, StyleSheet, ScrollView, Image, TouchableOpacity, ImageBackground, Animated } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useRouter } from 'expo-router'
import { LinearGradient } from 'expo-linear-gradient'
import Svg, { Path } from 'react-native-svg'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import { StatusBar } from 'expo-status-bar'
import * as Haptics from 'expo-haptics'
import { typography } from '../../src/theme/typography'
import { useAuthStore, useDietStore, useWorkoutStore } from '../../src/store'
import Button from '../../src/components/ui/Button'
import Badge from '../../src/components/ui/Badge'
import SectionHeader from '../../src/components/ui/SectionHeader'

const AnimatedPath = Animated.createAnimatedComponent(Path)

const CalorieArc = ({ consumed, target }: { consumed: number; target: number }) => {
  const radius = 50
  const strokeWidth = 10
  const center = radius + strokeWidth
  const width = center * 2
  const height = center + strokeWidth
  const circumference = Math.PI * radius

  const progressAnim = useRef(new Animated.Value(0)).current

  useEffect(() => {
    Animated.timing(progressAnim, {
      toValue: Math.min(consumed / (target || 1), 1),
      duration: 1000,
      useNativeDriver: false,
    }).start()
  }, [consumed, target])

  const strokeDashoffset = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [circumference, 0],
  })

  const pathD = `M ${strokeWidth} ${center} A ${radius} ${radius} 0 0 1 ${width - strokeWidth} ${center}`

  return (
    <View style={styles.arcContainer}>
      <Svg width={width} height={height}>
        <Path
          d={pathD}
          stroke="#2C2C2E"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          fill="none"
        />
        <AnimatedPath
          d={pathD}
          stroke="#FF6B00"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
        />
      </Svg>
      <View style={styles.arcTextContainer}>
        <Text style={styles.arcValue}>{consumed.toLocaleString()}</Text>
        <Text style={styles.arcLabel}>kcal</Text>
      </View>
    </View>
  )
}

export default function HomeScreen() {
  const router = useRouter()
  const insets = useSafeAreaInsets()

  // Connect stores for real data
  const user = useAuthStore((s: any) => s.user) || {}
  const todaysLog = useDietStore((s: any) => s.todaysLog)
  const todaysWorkout = useWorkoutStore((s: any) => s.todaysWorkout)

  const consumed = todaysLog?.totalCalories || 0
  const target = todaysLog?.targetCalories || 2500

  const currentStreak = user?.currentStreak || 0
  const totalWorkouts = user?.totalWorkouts || 0
  const points = user?.points || 0
  const fitnessGoal = user?.fitnessGoal || 'general_fitness'

  // Dynamic workout image via Unsplash
  const [workoutImage, setWorkoutImage] = useState<string | null>(null)

  useEffect(() => {
    if (todaysWorkout && !todaysWorkout.isRestDay) {
      const fetchImage = async () => {
        try {
          const query = encodeURIComponent(`gym ${todaysWorkout.focus || 'workout'}`)
          const key = process.env.EXPO_PUBLIC_UNSPLASH_KEY
          if (!key) {
            setWorkoutImage('https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?auto=format&fit=crop&w=800&q=80')
            return
          }
          const res = await fetch(`https://api.unsplash.com/search/photos?query=${query}&client_id=${key}&per_page=1`)
          const data = await res.json()
          if (data?.results?.[0]?.urls?.regular) {
            setWorkoutImage(data.results[0].urls.regular)
          }
        } catch (e) {
          console.error('Failed to fetch Unsplash image', e)
        }
      }
      fetchImage()
    }
  }, [todaysWorkout])

  const weekDays = ['M', 'T', 'W', 'T', 'F', 'S', 'S']
  const statuses = ['completed', 'completed', 'today', 'upcoming', 'upcoming', 'rest', 'upcoming']

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#000000' }} edges={['top']}>
      <StatusBar style="light" backgroundColor="#000000" />
      <ScrollView 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: Math.max(insets.top, 16), paddingBottom: 120 }}
      >
        {/* HEADER */}
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.greetingText}>Welcome back,</Text>
            <Text style={styles.nameText}>{user.name ? user.name.split(' ')[0] : 'Athlete'}</Text>
          </View>
          <View style={styles.headerRight}>
            <TouchableOpacity style={styles.bellButton}>
              <Ionicons name="notifications-outline" size={22} color="#8E8E93" />
            </TouchableOpacity>
            {user.avatar ? (
              <Image source={{ uri: user.avatar }} style={styles.avatar} />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <Text style={styles.avatarText}>{user.name?.[0]?.toUpperCase() || 'A'}</Text>
              </View>
            )}
          </View>
        </View>

        {/* CALORIE CARD */}
        <View style={styles.calorieCard}>
          <View style={styles.calorieLeft}>
            <View style={styles.calorieLabelRow}>
              <Ionicons name="flame-outline" size={14} color="#8E8E93" />
              <Text style={styles.calorieLabel}>Calories Burned</Text>
            </View>
            <Text style={styles.calorieTitle}>Your Daily{'\n'}Calories</Text>
            <Text style={styles.calorieProgress}>
              <Text style={{ color: '#FF6B00', fontFamily: 'Poppins_700Bold' }}>{consumed}</Text>
              <Text style={{ color: '#8E8E93' }}> / {target}</Text>
            </Text>
          </View>
          <View style={styles.calorieRight}>
            <CalorieArc consumed={consumed} target={target} />
          </View>
        </View>

        {/* STATS ROW */}
        {(currentStreak === 0 && totalWorkouts === 0) ? (
          <View style={[styles.statsCard, { marginHorizontal: 20, marginTop: 16, marginBottom: 16 }]}>
            <Text style={[typography.h3, { marginBottom: 12 }]}>Start your first workout! 🚀</Text>
            <Button title="Go to Train" onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
              router.push('/(tabs)/workout')
            }} />
          </View>
        ) : (
          <View style={styles.statsRow}>
            <View style={styles.statsCard}>
              <Ionicons name="flame" size={20} color="#FF6B00" style={{ marginBottom: 8 }} />
              <Text style={styles.statsValue}>{currentStreak}</Text>
              <Text style={styles.statsUnit}>days</Text>
            </View>
            <View style={styles.statsCard}>
              <Ionicons name="barbell" size={20} color="#FF6B00" style={{ marginBottom: 8 }} />
              <Text style={styles.statsValue}>{totalWorkouts}</Text>
              <Text style={styles.statsUnit}>total</Text>
            </View>
            <View style={styles.statsCard}>
              <Ionicons name="star" size={20} color="#FF6B00" style={{ marginBottom: 8 }} />
              <Text style={styles.statsValue}>{points}</Text>
              <Text style={styles.statsUnit}>earned</Text>
            </View>
          </View>
        )}

        {/* AI COACH CARD */}
        <View style={{ paddingHorizontal: 20 }}>
          <SectionHeader title="Your AI Coach" onSeeAll={() => {}} />
        </View>
        <View style={styles.coachCard}>
          <View style={styles.coachAvatar}>
            <Text style={{ fontSize: 24 }}>🤖</Text>
          </View>
          <View style={styles.coachInfo}>
            <Text style={styles.coachName}>Aethra AI</Text>
            <Text style={styles.coachStatus}>Always available · Powered by Groq</Text>
          </View>
          <TouchableOpacity style={styles.chatButton} onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
            router.push('/chat/trainer' as any)
          }}>
            <Ionicons name="chatbubble-ellipses" size={20} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        {/* TODAY'S EXERCISE */}
        <View style={{ paddingHorizontal: 20 }}>
          <SectionHeader title="Today's Exercise" onSeeAll={() => {}} />
        </View>
        <View style={styles.exerciseContainer}>
          {!todaysWorkout ? (
            <View style={styles.noPlanCard}>
              <Ionicons name="barbell" size={48} color="#FF6B00" style={{ marginBottom: 16 }} />
              <Text style={[typography.h3, { marginBottom: 8 }]}>No plan yet</Text>
              <Text style={[typography.body, { marginBottom: 20, textAlign: 'center' }]}>Let AI build your perfect plan</Text>
              <Button title="Generate My Plan" onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
                router.push('/(tabs)/workout')
              }} />
            </View>
          ) : todaysWorkout.isRestDay ? (
            <View style={styles.restDayCard}>
              <Text style={[typography.h3, { marginBottom: 8 }]}>😴 Rest Day</Text>
              <Text style={[typography.body, { color: '#8E8E93' }]}>Recovery is part of progress. Take it easy today!</Text>
            </View>
          ) : (
            <TouchableOpacity activeOpacity={0.9} onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
              router.push('/workout/active' as any)
            }}>
              <ImageBackground source={{ uri: workoutImage || 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?auto=format&fit=crop&w=800&q=80' }} style={styles.workoutCard} imageStyle={{ borderRadius: 20 }}>
                <LinearGradient colors={['transparent', '#000000CC']} locations={[0, 0.7]} style={styles.workoutGradient} />
                
                <View style={styles.playButtonTop}>
                  <Ionicons name="play" size={20} color="#000000" style={{ marginLeft: 2 }} />
                </View>

                <View style={styles.workoutContent}>
                  <Badge label={todaysWorkout.difficulty || 'Intermediate'} color="orange" style={{ marginBottom: 8 }} />
                  <Text style={styles.workoutTitle}>{todaysWorkout.focus}</Text>
                  <Text style={styles.workoutSubtitle}>{todaysWorkout.exercises?.length || 0} exercises</Text>
                  
                  <View style={styles.workoutStatsRow}>
                    <Text style={styles.workoutStatText}>⏱ {todaysWorkout.duration || 45} Minutes</Text>
                    <Text style={styles.workoutStatText}>🔥 {todaysWorkout.estimatedCalories || 300} cal</Text>
                  </View>
                </View>
              </ImageBackground>
            </TouchableOpacity>
          )}
        </View>

        {/* THIS WEEK */}
        <View style={{ paddingHorizontal: 20 }}>
          <SectionHeader title="This Week" />
        </View>
        <View style={styles.weekContainer}>
          {weekDays.map((day, i) => {
            const status = statuses[i]
            return (
              <View key={i} style={styles.dayCol}>
                <Text style={styles.dayText}>{day}</Text>
                <View style={[
                  styles.dayCircle,
                  status === 'completed' && styles.dayCircleCompleted,
                  status === 'today' && styles.dayCircleToday,
                  status === 'rest' && styles.dayCircleRest,
                  (status === 'upcoming' || status === 'missed') && styles.dayCircleEmpty,
                ]}>
                  {status === 'completed' && <Ionicons name="checkmark" size={16} color="#FFFFFF" />}
                  {status === 'rest' && <View style={styles.restLine} />}
                </View>
              </View>
            )
          })}
        </View>

        {/* AI TIP */}
        <View style={styles.tipCardWrapper}>
          <LinearGradient colors={['#1C1C1E', '#2C2C2E']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.tipCard}>
            <View style={styles.tipAvatar}>
              <Text style={{ fontSize: 20 }}>🤖</Text>
            </View>
            <View style={styles.tipContent}>
              <Text style={styles.tipLabel}>AETHRA TIP</Text>
              <Text style={styles.tipText}>
                Since your goal is {fitnessGoal.replace('_', ' ')}, aim to consume most of your carbs around your workout window for better performance.
              </Text>
            </View>
          </LinearGradient>
        </View>

      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  greetingText: {
    fontFamily: 'Poppins_400Regular',
    fontSize: 13,
    color: '#8E8E93',
  },
  nameText: {
    fontFamily: 'Poppins_700Bold',
    fontSize: 28,
    color: '#FFFFFF',
    marginTop: -2,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  bellButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#1C1C1E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  avatarPlaceholder: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#1C1C1E',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#38383A',
  },
  avatarText: {
    fontFamily: 'Poppins_700Bold',
    fontSize: 16,
    color: '#FF6B00',
  },
  calorieCard: {
    backgroundColor: '#1C1C1E',
    borderRadius: 24,
    padding: 20,
    marginHorizontal: 20,
    marginTop: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  calorieLeft: {
    flex: 1,
  },
  calorieLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  calorieLabel: {
    fontFamily: 'Poppins_500Medium',
    fontSize: 12,
    color: '#8E8E93',
  },
  calorieTitle: {
    fontFamily: 'Poppins_700Bold',
    fontSize: 20,
    color: '#FFFFFF',
    marginBottom: 8,
    lineHeight: 26,
  },
  calorieProgress: {
    fontFamily: 'Poppins_600SemiBold',
    fontSize: 14,
  },
  calorieRight: {
    width: 120,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arcContainer: {
    alignItems: 'center',
    justifyContent: 'flex-end',
    height: 60,
  },
  arcTextContainer: {
    position: 'absolute',
    bottom: -15,
    alignItems: 'center',
  },
  arcValue: {
    fontFamily: 'Poppins_900Black',
    fontSize: 28,
    color: '#FFFFFF',
    lineHeight: 34,
  },
  arcLabel: {
    fontFamily: 'Poppins_500Medium',
    fontSize: 13,
    color: '#8E8E93',
    marginTop: -4,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 20,
    marginTop: 16,
  },
  statsCard: {
    flex: 1,
    backgroundColor: '#1C1C1E',
    borderRadius: 16,
    padding: 14,
  },
  statsValue: {
    fontFamily: 'Poppins_800ExtraBold',
    fontSize: 24,
    color: '#FFFFFF',
    marginBottom: 2,
  },
  statsUnit: {
    fontFamily: 'Poppins_500Medium',
    fontSize: 11,
    color: '#8E8E93',
  },
  coachCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1C1C1E',
    borderRadius: 20,
    padding: 16,
    marginHorizontal: 20,
    marginBottom: 24,
  },
  coachAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FF6B0020',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  coachInfo: {
    flex: 1,
  },
  coachName: {
    fontFamily: 'Poppins_600SemiBold',
    fontSize: 15,
    color: '#FFFFFF',
    marginBottom: 2,
  },
  coachStatus: {
    fontFamily: 'Poppins_400Regular',
    fontSize: 12,
    color: '#8E8E93',
  },
  chatButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FF6B00',
    alignItems: 'center',
    justifyContent: 'center',
  },
  exerciseContainer: {
    paddingHorizontal: 20,
  },
  workoutCard: {
    height: 200,
    width: '100%',
    borderRadius: 20,
    overflow: 'hidden',
  },
  workoutGradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '60%',
  },
  playButtonTop: {
    position: 'absolute',
    top: 16,
    right: 16,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#CEFF00', // Image 3 specific lime play button
    alignItems: 'center',
    justifyContent: 'center',
  },
  workoutContent: {
    position: 'absolute',
    bottom: 16,
    left: 16,
    right: 16,
  },
  workoutTitle: {
    fontFamily: 'Poppins_700Bold',
    fontSize: 22,
    color: '#FFFFFF',
    marginBottom: 2,
  },
  workoutSubtitle: {
    fontFamily: 'Poppins_400Regular',
    fontSize: 13,
    color: '#EBEBF5',
    marginBottom: 12,
  },
  workoutStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  workoutStatText: {
    fontFamily: 'Poppins_600SemiBold',
    fontSize: 12,
    color: '#CEFF00', // Image 3 lime text
  },
  restDayCard: {
    backgroundColor: '#1C1C1E',
    borderRadius: 20,
    padding: 20,
  },
  noPlanCard: {
    backgroundColor: '#1C1C1E',
    borderRadius: 20,
    padding: 30,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#FF6B0040',
    borderStyle: 'dashed',
  },
  weekContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
  },
  dayCol: {
    alignItems: 'center',
    gap: 8,
  },
  dayText: {
    fontFamily: 'Poppins_500Medium',
    fontSize: 11,
    color: '#8E8E93',
  },
  dayCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCircleCompleted: {
    backgroundColor: '#FF6B00',
  },
  dayCircleToday: {
    borderWidth: 1.5,
    borderColor: '#FF6B00',
  },
  dayCircleRest: {
    backgroundColor: '#2C2C2E',
  },
  dayCircleEmpty: {
    backgroundColor: '#1C1C1E',
  },
  restLine: {
    width: 12,
    height: 2,
    backgroundColor: '#8E8E93',
    borderRadius: 1,
  },
  tipCardWrapper: {
    marginHorizontal: 20,
    marginTop: 32,
    borderRadius: 16,
    overflow: 'hidden',
  },
  tipCard: {
    flexDirection: 'row',
    borderLeftWidth: 3,
    borderLeftColor: '#FF6B00',
    padding: 16,
    alignItems: 'center',
  },
  tipAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FF6B0020',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  tipContent: {
    flex: 1,
  },
  tipLabel: {
    fontFamily: 'Poppins_600SemiBold',
    fontSize: 11,
    color: '#FF6B00',
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  tipText: {
    fontFamily: 'Poppins_400Regular',
    fontSize: 14,
    color: '#FFFFFF',
    lineHeight: 20,
  },
})