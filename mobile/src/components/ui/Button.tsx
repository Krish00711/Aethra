import React, { useRef } from 'react'
import { TouchableOpacity, Text, View, ActivityIndicator, Animated, StyleProp, ViewStyle, TextStyle } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { typography } from '../../theme/typography'

type Variant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger'
type Size = 'sm' | 'md' | 'lg'

interface Props {
  title: string
  onPress: () => void
  variant?: Variant
  size?: Size
  loading?: boolean
  disabled?: boolean
  icon?: React.ReactNode
  fullWidth?: boolean
  style?: StyleProp<ViewStyle>
}

export default function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  loading,
  disabled,
  icon,
  fullWidth,
  style,
}: Props) {
  const scaleAnim = useRef(new Animated.Value(1)).current

  const onPressIn = () => {
    Animated.spring(scaleAnim, { toValue: 0.96, useNativeDriver: true }).start()
  }
  const onPressOut = () => {
    Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true }).start()
  }

  // Size styles
  let paddingVertical = 14
  let fontSize = 15
  let borderRadius = 12

  if (size === 'sm') {
    paddingVertical = 8
    fontSize = 13
    borderRadius = 10
  } else if (size === 'lg') {
    paddingVertical = 18
    fontSize = 17
    borderRadius = 14
  } else {
    paddingVertical = 14
    fontSize = 15
    borderRadius = variant === 'primary' ? 14 : 12
  }

  const baseContainerStyle: ViewStyle = {
    paddingVertical,
    paddingHorizontal: 16,
    borderRadius,
    alignItems: 'center',
    justifyContent: 'center',
    width: fullWidth ? '100%' : undefined,
    flexDirection: 'row',
    opacity: disabled ? 0.6 : 1,
  }

  const baseTextStyle: TextStyle = {
    fontFamily: size === 'sm' ? typography.buttonSmall.fontFamily : typography.button.fontFamily,
    fontSize,
    letterSpacing: typography.button.letterSpacing,
  }

  const renderContent = (color: string) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
      {icon}
      {loading ? (
        <ActivityIndicator color={color} style={{ marginLeft: icon ? 8 : 0 }} />
      ) : (
        <Text style={[baseTextStyle, { color, marginLeft: icon ? 8 : 0 }]}>{title}</Text>
      )}
    </View>
  )

  const animatedStyle = { transform: [{ scale: scaleAnim }] }

  if (variant === 'primary') {
    return (
      <TouchableOpacity activeOpacity={0.9} onPress={onPress} disabled={disabled || loading} onPressIn={onPressIn} onPressOut={onPressOut} style={style}>
        <Animated.View style={animatedStyle}>
          <LinearGradient colors={['#FF6B00', '#FF8C33']} style={baseContainerStyle}>
            {renderContent('#FFFFFF')}
          </LinearGradient>
        </Animated.View>
      </TouchableOpacity>
    )
  }

  if (variant === 'danger') {
    return (
      <TouchableOpacity activeOpacity={0.9} onPress={onPress} disabled={disabled || loading} onPressIn={onPressIn} onPressOut={onPressOut} style={style}>
        <Animated.View style={animatedStyle}>
          <LinearGradient colors={['#FF3B30', '#FF6B30']} style={baseContainerStyle}>
            {renderContent('#FFFFFF')}
          </LinearGradient>
        </Animated.View>
      </TouchableOpacity>
    )
  }

  if (variant === 'secondary') {
    return (
      <TouchableOpacity activeOpacity={0.9} onPress={onPress} disabled={disabled || loading} onPressIn={onPressIn} onPressOut={onPressOut} style={style}>
        <Animated.View style={[baseContainerStyle, { backgroundColor: '#1C1C1E', borderWidth: 1, borderColor: '#38383A' }, animatedStyle]}>
          {renderContent('#FFFFFF')}
        </Animated.View>
      </TouchableOpacity>
    )
  }

  if (variant === 'outline') {
    return (
      <TouchableOpacity activeOpacity={0.9} onPress={onPress} disabled={disabled || loading} onPressIn={onPressIn} onPressOut={onPressOut} style={style}>
        <Animated.View style={[baseContainerStyle, { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: '#FF6B00' }, animatedStyle]}>
          {renderContent('#FF6B00')}
        </Animated.View>
      </TouchableOpacity>
    )
  }

  // ghost
  return (
    <TouchableOpacity activeOpacity={0.9} onPress={onPress} disabled={disabled || loading} onPressIn={onPressIn} onPressOut={onPressOut} style={style}>
      <Animated.View style={[baseContainerStyle, { backgroundColor: 'transparent' }, animatedStyle]}>
        {renderContent('#FF6B00')}
      </Animated.View>
    </TouchableOpacity>
  )
}
