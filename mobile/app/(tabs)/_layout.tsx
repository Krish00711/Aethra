import React, { useRef } from 'react'
import { View, TouchableOpacity, Text, Animated, StyleSheet } from 'react-native'
import { Tabs } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { BlurView } from 'expo-blur'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

const TABS = [
  { name: 'home', label: 'Home', icon: 'home-outline', iconFocused: 'home' },
  { name: 'workout', label: 'Train', icon: 'barbell-outline', iconFocused: 'barbell' },
  { name: 'diet', label: 'Nutrition', icon: 'nutrition-outline', iconFocused: 'nutrition' },
  { name: 'progress', label: 'Progress', icon: 'trending-up-outline', iconFocused: 'trending-up' },
  { name: 'profile', label: 'Profile', icon: 'person-outline', iconFocused: 'person' },
]

function TabBarButton({ isFocused, onPress, label, icon, iconFocused }: any) {
  const scaleAnim = useRef(new Animated.Value(1)).current

  const handlePressIn = () => {
    Animated.spring(scaleAnim, { toValue: 0.85, useNativeDriver: true }).start()
  }

  const handlePressOut = () => {
    Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true }).start()
    onPress()
  }

  const color = isFocused ? '#FF6B00' : '#48484A'
  const currentIcon = isFocused ? iconFocused : icon

  return (
    <TouchableOpacity
      activeOpacity={1}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={styles.tabButton}
    >
      <Animated.View style={[styles.tabContent, { transform: [{ scale: scaleAnim }] }]}>
        <Ionicons name={currentIcon as any} size={24} color={color} />
        <Text style={[
          styles.tabLabel, 
          { 
            color,
            fontFamily: isFocused ? 'Poppins_600SemiBold' : 'Poppins_400Regular' 
          }
        ]}>
          {label}
        </Text>
        {isFocused && <View style={styles.activeDot} />}
      </Animated.View>
    </TouchableOpacity>
  )
}

function CustomTabBar({ state, descriptors, navigation }: any) {
  const insets = useSafeAreaInsets()
  const paddingBottom = Math.max(insets.bottom, 24)
  const height = 60 + paddingBottom // 12 + 48 + paddingBottom

  return (
    <View style={styles.tabBarContainer}>
      <BlurView intensity={80} tint="dark" style={[styles.blurView, { paddingBottom, height }]}>
        {state.routes.map((route: any, index: number) => {
          const isFocused = state.index === index

          const tabInfo = TABS.find(t => t.name === route.name)
          if (!tabInfo) return null

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            })

            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name)
            }
          }

          return (
            <TabBarButton
              key={route.key}
              isFocused={isFocused}
              onPress={onPress}
              label={tabInfo.label}
              icon={tabInfo.icon}
              iconFocused={tabInfo.iconFocused}
            />
          )
        })}
      </BlurView>
    </View>
  )
}

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="home" />
      <Tabs.Screen name="workout" />
      <Tabs.Screen name="diet" />
      <Tabs.Screen name="progress" />
      <Tabs.Screen name="profile" />
    </Tabs>
  )
}

const styles = StyleSheet.create({
  tabBarContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    borderTopWidth: 0.5,
    borderTopColor: '#38383A',
    overflow: 'hidden',
  },
  blurView: {
    flexDirection: 'row',
    backgroundColor: '#000000CC',
    paddingTop: 12,
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  tabContent: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  tabLabel: {
    fontSize: 10,
    marginTop: 4,
  },
  activeDot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: '#FF6B00',
    position: 'absolute',
    bottom: -6,
  },
})
