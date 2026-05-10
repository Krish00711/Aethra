import React, { useState } from 'react'
import { View, Text, TextInput, StyleSheet, TouchableOpacity, KeyboardTypeOptions, StyleProp, ViewStyle } from 'react-native'
import colors from '../../theme/colors'
import spacing from '../../theme/spacing'

interface Props {
  label?: string
  placeholder: string
  value: string
  onChangeText: (t: string) => void
  error?: string
  secureTextEntry?: boolean
  keyboardType?: KeyboardTypeOptions
  leftIcon?: React.ReactNode
  rightIcon?: React.ReactNode
  multiline?: boolean
  editable?: boolean
  style?: StyleProp<ViewStyle>
}

export default function Input(props: Props) {
  const { label, placeholder, value, onChangeText, error, secureTextEntry, keyboardType, leftIcon, rightIcon, multiline, editable = true, style } = props
  const [focused, setFocused] = useState(false)
  const [visible, setVisible] = useState(!secureTextEntry)

  const borderColor = error ? colors.error : focused ? colors.primary : colors.border

  return (
    <View style={[{ marginBottom: spacing.md }, style]}>
      {label ? <Text style={{ color: colors.textSecondary, marginBottom: 6 }}>{label}</Text> : null}
      <View style={[styles.container, { borderColor }] }>
        {leftIcon}
        <TextInput
          style={[styles.input, { color: colors.textPrimary }]}
          placeholder={placeholder}
          placeholderTextColor={colors.textSecondary}
          value={value}
          onChangeText={onChangeText}
          secureTextEntry={!visible}
          keyboardType={keyboardType}
          multiline={multiline}
          editable={editable}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        />
        {secureTextEntry ? (
          <TouchableOpacity onPress={() => setVisible(v => !v)} style={{ padding: 8 }}>
            <Text style={{ color: colors.textSecondary }}>{visible ? 'Hide' : 'Show'}</Text>
          </TouchableOpacity>
        ) : (
          rightIcon
        )}
      </View>
      {error ? <Text style={{ color: colors.error, marginTop: 6 }}>{error}</Text> : null}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderRadius: spacing.inputRadius,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  input: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 8,
  },
})
