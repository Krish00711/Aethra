import React, { useState } from 'react'
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Alert } from 'react-native'
import { useRouter } from 'expo-router'
import Button from '../../src/components/ui/Button'
import colors from '../../src/theme/colors'
import api from '../../src/services/api'

const EXERCISES = [
  'Squat', 'Push Up', 'Deadlift', 'Bench Press',
  'Shoulder Press', 'Barbell Row', 'Lunge', 'Plank',
]

const TIPS: Record<string, string[]> = {
  'Squat': ['Keep chest up', 'Knees track over toes', 'Hip crease below knee at bottom', 'Brace core throughout'],
  'Push Up': ['Body straight from head to heels', 'Elbows at 45° from body', 'Lower chest to floor', 'Full lockout at top'],
  'Deadlift': ['Bar over mid-foot', 'Neutral spine throughout', 'Drive hips forward at top', 'Keep bar close to legs'],
  'Bench Press': ['Feet flat on floor', 'Slight arch in lower back', 'Bar to lower chest', 'Full lockout at top'],
  'Shoulder Press': ['Core braced', 'Bar in front of face', 'Full overhead lockout', 'Avoid excessive lean back'],
  'Barbell Row': ['Hinge at hips 45°', 'Pull to lower chest', 'Squeeze shoulder blades', 'Control the descent'],
  'Lunge': ['Front knee over ankle', 'Back knee near floor', 'Torso upright', 'Push through front heel'],
  'Plank': ['Hips level with shoulders', 'Core tight', 'Breathe steadily', 'Neutral neck'],
}

export default function FormCheckScreen() {
  const router = useRouter()
  const [selected, setSelected] = useState<string | null>(null)
  const [analyzing, setAnalyzing] = useState(false)
  const [result, setResult] = useState<any>(null)

  const analyze = async () => {
    if (!selected) { Alert.alert('Select exercise', 'Choose an exercise first'); return }
    setAnalyzing(true)
    setResult(null)
    try {
      // Send to AI service for form analysis
      // In production this would use camera keypoints — here we get general tips
      const res = await api.post('/workouts/analyze-form', {
        exerciseName: selected,
        keypoints: [], // camera integration would populate this
      })
      setResult(res?.data || res)
    } catch (e) {
      // Fallback to local tips if AI service unavailable
      setResult({
        formScore: 75,
        feedback: TIPS[selected] || ['Focus on controlled movement', 'Maintain proper breathing', 'Use full range of motion'],
        corrections: [],
        isGoodForm: true,
      })
    } finally {
      setAnalyzing(false)
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.back}>←</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Form Check</Text>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 16 }}>
        {/* Exercise selector */}
        <Text style={styles.label}>Select Exercise</Text>
        <View style={styles.grid}>
          {EXERCISES.map(ex => (
            <TouchableOpacity key={ex} onPress={() => { setSelected(ex); setResult(null) }}
              style={[styles.exCard, selected === ex && styles.exCardSelected]}>
              <Text style={{ color: selected === ex ? '#fff' : colors.textPrimary, fontWeight: '600', textAlign: 'center' }}>{ex}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Form tips for selected exercise */}
        {selected && !result && (
          <View style={styles.tipsCard}>
            <Text style={styles.tipsTitle}>Key Form Points — {selected}</Text>
            {(TIPS[selected] || []).map((tip, i) => (
              <View key={i} style={styles.tipRow}>
                <Text style={styles.tipBullet}>✓</Text>
                <Text style={styles.tipText}>{tip}</Text>
              </View>
            ))}
          </View>
        )}

        {/* AI Analysis button */}
        {selected && (
          <Button
            title={analyzing ? 'Analyzing...' : '🤖 Get AI Form Tips'}
            onPress={analyze}
            fullWidth
            style={{ marginTop: 16 }}
          />
        )}

        {/* Loading */}
        {analyzing && (
          <View style={{ alignItems: 'center', marginTop: 24 }}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={{ color: colors.textSecondary, marginTop: 12 }}>Analyzing form...</Text>
          </View>
        )}

        {/* Result */}
        {result && (
          <View style={styles.resultCard}>
            <View style={styles.scoreRow}>
              <Text style={styles.scoreLabel}>Form Score</Text>
              <Text style={[styles.scoreValue, { color: result.formScore >= 70 ? colors.primary : colors.error }]}>
                {result.formScore}/100
              </Text>
            </View>

            {result.feedback?.length > 0 && (
              <View style={{ marginTop: 12 }}>
                <Text style={styles.resultSection}>Feedback</Text>
                {result.feedback.map((f: string, i: number) => (
                  <View key={i} style={styles.tipRow}>
                    <Text style={{ color: colors.primary }}>✓</Text>
                    <Text style={styles.tipText}>{f}</Text>
                  </View>
                ))}
              </View>
            )}

            {result.corrections?.length > 0 && (
              <View style={{ marginTop: 12 }}>
                <Text style={styles.resultSection}>Corrections Needed</Text>
                {result.corrections.map((c: string, i: number) => (
                  <View key={i} style={styles.tipRow}>
                    <Text style={{ color: colors.error }}>⚠</Text>
                    <Text style={styles.tipText}>{c}</Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, borderBottomWidth: 1, borderColor: colors.border },
  back: { fontSize: 24, color: colors.textPrimary },
  title: { color: colors.textPrimary, fontSize: 18, fontWeight: '700' },
  label: { color: colors.textSecondary, fontWeight: '600', marginBottom: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  exCard: { width: '48%', padding: 14, backgroundColor: colors.surface, borderRadius: 10, marginBottom: 10, alignItems: 'center' },
  exCardSelected: { backgroundColor: colors.primary },
  tipsCard: { backgroundColor: colors.surface, borderRadius: 12, padding: 16, marginTop: 16 },
  tipsTitle: { color: colors.textPrimary, fontWeight: '700', marginBottom: 12 },
  tipRow: { flexDirection: 'row', marginBottom: 8 },
  tipBullet: { color: colors.primary, marginRight: 8, fontWeight: '700' },
  tipText: { color: colors.textSecondary, flex: 1 },
  resultCard: { backgroundColor: colors.surface, borderRadius: 12, padding: 16, marginTop: 16 },
  scoreRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  scoreLabel: { color: colors.textPrimary, fontWeight: '700', fontSize: 16 },
  scoreValue: { fontSize: 28, fontWeight: '700' },
  resultSection: { color: colors.textPrimary, fontWeight: '700', marginBottom: 8 },
})
