import React, { useState } from 'react'
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native'
import { Ionicons } from '@expo/vector-icons'

interface SetRowProps {
  setNumber: number
  reps: number
  weight: number
  isCompleted: boolean
  onComplete: (reps: number, weight: number) => void
}

export default function SetRow({
  setNumber,
  reps: initialReps,
  weight: initialWeight,
  isCompleted,
  onComplete,
}: SetRowProps) {
  const [reps, setReps] = useState(String(initialReps))
  const [weight, setWeight] = useState(String(initialWeight))
  const [completed, setCompleted] = useState(isCompleted)

  const handleToggle = () => {
    const newCompleted = !completed
    setCompleted(newCompleted)
    if (newCompleted) {
      onComplete(parseInt(reps) || 0, parseFloat(weight) || 0)
    }
  }

  return (
    <View
      style={[
        styles.container,
        completed && styles.completedContainer,
      ]}
    >
      {/* Set Number */}
      <View style={styles.setNumber}>
        <Text style={styles.setNumberText}>Set {setNumber}</Text>
      </View>

      {/* Reps Input */}
      <View style={styles.inputGroup}>
        <Text style={styles.label}>Reps</Text>
        <TextInput
          style={styles.input}
          value={reps}
          onChangeText={setReps}
          keyboardType="number-pad"
          editable={!completed}
          maxLength={3}
        />
      </View>

      {/* Weight Input */}
      <View style={styles.inputGroup}>
        <Text style={styles.label}>Weight (kg)</Text>
        <TextInput
          style={styles.input}
          value={weight}
          onChangeText={setWeight}
          keyboardType="decimal-pad"
          editable={!completed}
          maxLength={5}
        />
      </View>

      {/* Complete Checkbox */}
      <TouchableOpacity
        style={[
          styles.checkbox,
          completed && styles.checkedCheckbox,
        ]}
        onPress={handleToggle}
      >
        {completed && (
          <Ionicons name="checkmark" size={16} color="#fff" />
        )}
      </TouchableOpacity>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#fff',
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#f0f0f0',
  },
  completedContainer: {
    backgroundColor: '#f0fff0',
    borderColor: '#2ecc71',
  },
  setNumber: {
    width: 50,
  },
  setNumberText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#666',
  },
  inputGroup: {
    flex: 1,
    marginHorizontal: 8,
  },
  label: {
    fontSize: 10,
    color: '#999',
    marginBottom: 2,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 6,
    fontSize: 12,
    color: '#000',
    backgroundColor: '#fafafa',
  },
  checkbox: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#ddd',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  checkedCheckbox: {
    backgroundColor: '#2ecc71',
    borderColor: '#2ecc71',
  },
})
