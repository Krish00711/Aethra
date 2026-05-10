import React from 'react'
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native'
import colors from '../../theme/colors'

interface Props {
  uri?: string
  name: string
  size?: number
  onPress?: () => void
}

function nameToColor(name: string) {
  let hash = 0
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash)
  const hue = Math.abs(hash) % 360
  return `hsl(${hue} 60% 40%)`
}

export default function Avatar({ uri, name, size = 40, onPress }: Props) {
  const initials = name ? name.charAt(0).toUpperCase() : '?'
  const bg = nameToColor(name || 'user')

  const Content = (
    <View style={[styles.container, { width: size, height: size, borderRadius: size / 2, backgroundColor: uri ? 'transparent' : bg }]}>
      {uri ? <Image source={{ uri }} style={{ width: size, height: size, borderRadius: size / 2 }} /> : <Text style={[styles.text, { fontSize: size / 2 }]}>{initials}</Text>}
    </View>
  )

  if (onPress) return <TouchableOpacity onPress={onPress}>{Content}</TouchableOpacity>
  return Content
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  text: { color: '#fff', fontWeight: '700' },
})
