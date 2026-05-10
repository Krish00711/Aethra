import React, { useEffect, useState } from 'react'
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Alert } from 'react-native'
import { useRouter } from 'expo-router'
import colors from '../../src/theme/colors'
import api from '../../src/services/api'
import Button from '../../src/components/ui/Button'

export default function WeeklyReviewScreen() {
  const router = useRouter()
  const [review, setReview] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)

  useEffect(() => {
    loadLatestReview()
  }, [])

  const loadLatestReview = async () => {
    setLoading(true)
    try {
      const res: any = await api.get('/review/latest')
      const data = res?.data?.review || res?.review || res?.data || res
      setReview(data)
    } catch (e) {
      // No review yet
      setReview(null)
    } finally {
      setLoading(false)
    }
  }

  const generateReview = async () => {
    setGenerating(true)
    try {
      const res: any = await api.post('/review/generate', {})
      const data = res?.data?.review || res?.review || res?.data || res
      setReview(data)
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to generate review')
    } finally {
      setGenerating(false)
    }
  }

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    )
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.back}>←</Text>
        </TouchableOpacity>
        <Text style={styles.title}>📊 Weekly Review</Text>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 16 }}>
        {!review ? (
          <View style={styles.emptyState}>
            <Text style={{ fontSize: 48 }}>📊</Text>
            <Text style={styles.emptyTitle}>No review yet</Text>
            <Text style={styles.emptyDesc}>
              Generate your weekly AI review to see your progress summary, achievements, and recommendations.
            </Text>
            <Button
              title={generating ? 'Generating...' : '🤖 Generate Weekly Review'}
              onPress={generateReview}
              style={{ marginTop: 20 }}
              fullWidth
            />
            {generating && (
              <View style={{ marginTop: 16, alignItems: 'center' }}>
                <ActivityIndicator color={colors.primary} />
                <Text style={{ color: colors.textSecondary, marginTop: 8 }}>Analyzing your week...</Text>
              </View>
            )}
          </View>
        ) : (
          <>
            {/* Week summary */}
            <View style={styles.summaryCard}>
              <Text style={styles.weekLabel}>Week of {new Date().toLocaleDateString()}</Text>
              <Text style={styles.summaryText}>{review?.aiSummary || review?.summary || 'Great week!'}</Text>
            </View>

            {/* Stats grid */}
            <View style={styles.statsGrid}>
              <View style={styles.statBox}>
                <Text style={styles.statNum}>{review?.workoutsCompleted || review?.stats?.workoutsCompleted || 0}</Text>
                <Text style={styles.statLabel}>Workouts</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statNum}>{review?.avgCalories || review?.stats?.avgCalories || '-'}</Text>
                <Text style={styles.statLabel}>Avg Calories</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statNum}>{review?.streak || review?.stats?.streak || 0}</Text>
                <Text style={styles.statLabel}>Streak</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statNum}>{review?.score || review?.stats?.score || '-'}</Text>
                <Text style={styles.statLabel}>Score</Text>
              </View>
            </View>

            {/* Achievements */}
            {(review?.topAchievements || []).length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>🏆 Top Achievements</Text>
                {(review.topAchievements || []).map((a: string, i: number) => (
                  <View key={i} style={styles.listRow}>
                    <Text style={{ color: colors.primary, marginRight: 8 }}>✓</Text>
                    <Text style={styles.listText}>{a}</Text>
                  </View>
                ))}
              </View>
            )}

            {/* Areas to improve */}
            {(review?.areasToImprove || []).length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>📈 Areas to Improve</Text>
                {(review.areasToImprove || []).map((a: string, i: number) => (
                  <View key={i} style={styles.listRow}>
                    <Text style={{ color: colors.primary, marginRight: 8 }}>→</Text>
                    <Text style={styles.listText}>{a}</Text>
                  </View>
                ))}
              </View>
            )}

            {/* Next week recommendations */}
            {(review?.nextWeekRecommendations || []).length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>🎯 Next Week Plan</Text>
                {(review.nextWeekRecommendations || []).map((r: string, i: number) => (
                  <View key={i} style={styles.listRow}>
                    <Text style={{ color: colors.primary, marginRight: 8 }}>•</Text>
                    <Text style={styles.listText}>{r}</Text>
                  </View>
                ))}
              </View>
            )}

            {/* Motivational message */}
            {review?.motivationalMessage && (
              <View style={styles.motivationCard}>
                <Text style={styles.motivationText}>"{review.motivationalMessage}"</Text>
              </View>
            )}

            <Button
              title="🔄 Regenerate Review"
              onPress={generateReview}
              variant="secondary"
              fullWidth
              style={{ marginTop: 16 }}
            />
          </>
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
  emptyState: { alignItems: 'center', marginTop: 60, padding: 20 },
  emptyTitle: { color: colors.textPrimary, fontSize: 20, fontWeight: '700', marginTop: 16 },
  emptyDesc: { color: colors.textSecondary, textAlign: 'center', marginTop: 8, lineHeight: 22 },
  summaryCard: { backgroundColor: colors.primary, borderRadius: 16, padding: 20, marginBottom: 16 },
  weekLabel: { color: '#fff', opacity: 0.8, fontSize: 12, marginBottom: 8 },
  summaryText: { color: '#fff', fontSize: 16, lineHeight: 24 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 16 },
  statBox: { width: '48%', backgroundColor: colors.surface, borderRadius: 12, padding: 16, marginBottom: 8, alignItems: 'center' },
  statNum: { color: colors.primary, fontSize: 28, fontWeight: '700' },
  statLabel: { color: colors.textSecondary, marginTop: 4, fontSize: 12 },
  section: { backgroundColor: colors.surface, borderRadius: 12, padding: 16, marginBottom: 12 },
  sectionTitle: { color: colors.textPrimary, fontWeight: '700', fontSize: 15, marginBottom: 12 },
  listRow: { flexDirection: 'row', marginBottom: 8, alignItems: 'flex-start' },
  listText: { color: colors.textSecondary, flex: 1, lineHeight: 20 },
  motivationCard: { backgroundColor: colors.surfaceHighlight, borderRadius: 12, padding: 20, marginBottom: 12, borderLeftWidth: 4, borderLeftColor: colors.primary },
  motivationText: { color: colors.textPrimary, fontSize: 16, fontStyle: 'italic', lineHeight: 24 },
})
