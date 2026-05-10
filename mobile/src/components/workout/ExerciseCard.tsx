import React from 'react'
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native'

interface WorkoutExercise {
  id: string
  name: string
  sets: number
  reps: number
  weight?: number
  muscleGroup?: string
  equipment?: string[]
  restTime?: number
}

interface ExerciseCardProps {
  exercise: WorkoutExercise
  index: number
  isCompleted?: boolean
  isCurrent?: boolean
  onPress?: () => void
}

export default function ExerciseCard({
  exercise,
  index,
  isCompleted,
  isCurrent,
  onPress,
}: ExerciseCardProps) {
  return (
    <TouchableOpacity
      style={[
        styles.container,
        isCurrent && styles.currentBorder,
        isCompleted && styles.completedBg,
      ]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      {/* Index Circle */}
      <View
        style={[
          styles.indexCircle,
          isCurrent && styles.currentIndex,
          isCompleted && styles.completedIndex,
        ]}
      >
        <Text
          style={[
            styles.indexText,
            (isCurrent || isCompleted) && styles.indexTextLight,
          ]}
        >
          {index + 1}
        </Text>
      </View>

      {/* Exercise Details */}
      <View style={styles.detailsContainer}>
        <Text style={styles.exerciseName}>{exercise.name}</Text>

        {exercise.muscleGroup && (
          <View style={styles.badgeRow}>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{exercise.muscleGroup}</Text>
            </View>
          </View>
        )}

        <Text style={styles.meta}>
          {exercise.sets}×{exercise.reps}
          {exercise.restTime && ` | ${exercise.restTime}s rest`}
        </Text>

        {exercise.equipment && exercise.equipment.length > 0 && (
          <View style={styles.equipmentRow}>
            {exercise.equipment.map((eq, i) => (
              <View key={i} style={styles.equipmentTag}>
                <Text style={styles.equipmentText}>{eq}</Text>
              </View>
            ))}
          </View>
        )}
      </View>
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#f0f0f0',
  },
  currentBorder: {
    borderColor: '#4facfe',
    borderWidth: 2,
  },
  completedBg: {
    backgroundColor: '#f0fff0',
  },
  indexCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  currentIndex: {
    backgroundColor: '#4facfe',
  },
  completedIndex: {
    backgroundColor: '#2ecc71',
  },
  indexText: {
    fontWeight: '700',
    color: '#666',
    fontSize: 14,
  },
  indexTextLight: {
    color: '#fff',
  },
  detailsContainer: {
    flex: 1,
  },
  exerciseName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#000',
    marginBottom: 6,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 6,
  },
  badge: {
    backgroundColor: '#e3f2fd',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    marginRight: 6,
    marginBottom: 4,
  },
  badgeText: {
    fontSize: 11,
    color: '#1976d2',
    fontWeight: '600',
  },
  meta: {
    fontSize: 12,
    color: '#666',
    marginBottom: 6,
  },
  equipmentRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  equipmentTag: {
    backgroundColor: '#f5f5f5',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    marginRight: 4,
    marginBottom: 4,
  },
  equipmentText: {
    fontSize: 11,
    color: '#666',
  },
})
