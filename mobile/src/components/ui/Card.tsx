import React from 'react'
import { View, TouchableOpacity, ViewStyle, StyleProp } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import colors from '../../theme/colors'
import spacing from '../../theme/spacing'

interface Props {
  children: React.ReactNode
  style?: StyleProp<ViewStyle>
  onPress?: () => void
  gradient?: boolean
  padding?: number
}

export default function Card({ children, style, onPress, gradient, padding = 16 }: Props) {
  const Container: any = onPress ? TouchableOpacity : View
  const content = (
    <View style={[{ padding, borderRadius: spacing.cardRadius, backgroundColor: colors.surface }, style as any]}>{children}</View>
  )

  if (gradient) {
    return (
      <Container onPress={onPress} style={{ borderRadius: spacing.cardRadius }}>
        <LinearGradient colors={[colors.surfaceHighlight, colors.surface]} style={{ borderRadius: spacing.cardRadius }}>
          {content}
        </LinearGradient>
      </Container>
    )
  }

  return (
    <Container onPress={onPress} style={style}>
      {content}
    </Container>
  )
}
