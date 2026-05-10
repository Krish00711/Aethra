import React from 'react'
import { View, ActivityIndicator, Text, StyleSheet } from 'react-native'
import colors from '../../theme/colors'

interface Props { message?: string }

export default function Loader({ message }: Props) {
  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={colors.primary} />
      {message ? <Text style={styles.text}>{message}</Text> : null}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 },
  text: { marginTop: 12, color: colors.textSecondary },
})
