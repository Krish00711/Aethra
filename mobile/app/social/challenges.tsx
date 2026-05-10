import React, { useEffect, useState } from 'react'
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal, Alert } from 'react-native'
import { useRouter } from 'expo-router'
import Button from '../../src/components/ui/Button'
import ProgressBar from '../../src/components/ui/ProgressBar'
import colors from '../../src/theme/colors'
import api from '../../src/services/api'

const CHALLENGE_TEMPLATES = [
  { id: '1', title: '7-Day Streak', description: 'Work out 7 days in a row', icon: '🔥', target: 7, unit: 'days', category: 'consistency' },
  { id: '2', title: '10,000 Steps', description: 'Hit 10k steps in a single day', icon: '👟', target: 10000, unit: 'steps', category: 'cardio' },
  { id: '3', title: '5 Workouts This Week', description: 'Complete 5 workouts this week', icon: '💪', target: 5, unit: 'workouts', category: 'volume' },
  { id: '4', title: 'Drink 2.5L Water', description: 'Stay hydrated for 7 days straight', icon: '💧', target: 7, unit: 'days', category: 'health' },
  { id: '5', title: '100 Push Ups', description: 'Complete 100 push ups in one session', icon: '🏋️', target: 100, unit: 'reps', category: 'strength' },
  { id: '6', title: 'Sleep 8 Hours', description: 'Get 8+ hours sleep for 5 nights', icon: '😴', target: 5, unit: 'nights', category: 'recovery' },
]

export default function ChallengesScreen() {
  const router = useRouter()
  const [active, setActive] = useState<any[]>([])
  const [leaderboard, setLeaderboard] = useState<any[]>([])
  const [showModal, setShowModal] = useState(false)
  const [joining, setJoining] = useState<string | null>(null)

  useEffect(() => {
    ;(async () => {
      try {
        const [challengesRes, leaderRes] = await Promise.allSettled([
          api.get('/social/challenges'),
          api.get('/social/leaderboard'),
        ])
        if (challengesRes.status === 'fulfilled') {
          const d = challengesRes.value as any
          setActive(d?.challenges ?? d ?? [])
        }
        if (leaderRes.status === 'fulfilled') {
          const d = leaderRes.value as any
          setLeaderboard(d?.leaderboard ?? d ?? [])
        }
      } catch { /* silent */ }
    })()
  }, [])

  const joinChallenge = async (challenge: any) => {
    setJoining(challenge.id)
    try {
      await api.post('/social/challenge', { challengeType: challenge.category, target: challenge.target })
      setActive(prev => [...prev, { ...challenge, progress: 0, joined: true }])
      setShowModal(false)
      Alert.alert('Challenge Joined! 🎉', `You've joined "${challenge.title}". Good luck!`)
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to join challenge')
    } finally {
      setJoining(null)
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.back}>←</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Challenges</Text>
        <TouchableOpacity onPress={() => setShowModal(true)}>
          <Text style={{ color: colors.primary, fontWeight: '700' }}>+ Join</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16 }}>
        {/* Active challenges */}
        {active.length > 0 ? (
          <>
            <Text style={styles.sectionTitle}>Your Active Challenges</Text>
            {active.map((c, i) => {
              const pct = Math.min(100, ((c.progress || 0) / (c.target || 1)) * 100)
              return (
                <View key={i} style={styles.challengeCard}>
                  <View style={styles.challengeHeader}>
                    <Text style={{ fontSize: 28 }}>{c.icon || '🏆'}</Text>
                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <Text style={styles.challengeTitle}>{c.title}</Text>
                      <Text style={styles.challengeDesc}>{c.description}</Text>
                    </View>
                    <Text style={styles.challengePct}>{Math.round(pct)}%</Text>
                  </View>
                  <ProgressBar progress={pct} style={{ marginTop: 12 }} />
                  <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 6 }}>
                    {c.progress || 0} / {c.target} {c.unit}
                  </Text>
                </View>
              )
            })}
          </>
        ) : (
          <View style={styles.emptyState}>
            <Text style={{ fontSize: 48 }}>🏆</Text>
            <Text style={styles.emptyTitle}>No active challenges</Text>
            <Text style={styles.emptyDesc}>Join a challenge to compete and stay motivated</Text>
            <Button title="Browse Challenges" onPress={() => setShowModal(true)} style={{ marginTop: 16 }} />
          </View>
        )}

        {/* Leaderboard */}
        <View style={styles.leaderCard}>
          <Text style={styles.sectionTitle}>🏅 Weekly Leaderboard</Text>
          {leaderboard.length > 0 ? (
            leaderboard.slice(0, 5).map((u: any, i: number) => {
              const badge = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`
              return (
                <View key={i} style={styles.leaderRow}>
                  <Text style={{ fontSize: 20 }}>{badge}</Text>
                  <Text style={styles.leaderName}>{u.name ?? u.userName ?? 'User'}</Text>
                  <Text style={styles.leaderPoints}>{u.points ?? u.weeklyPoints ?? 0} pts</Text>
                </View>
              )
            })
          ) : (
            <Text style={{ color: colors.textMuted, textAlign: 'center', paddingVertical: 12 }}>
              Leaderboard loading…
            </Text>
          )}
        </View>
      </ScrollView>

      {/* Browse challenges modal */}
      <Modal visible={showModal} transparent animationType="slide">
        <View style={{ flex: 1, backgroundColor: '#00000080', justifyContent: 'flex-end' }}>
          <View style={{ backgroundColor: colors.background, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, maxHeight: '80%' }}>
            <Text style={{ color: colors.textPrimary, fontSize: 16, fontWeight: '700', marginBottom: 16 }}>Browse Challenges</Text>
            <ScrollView>
              {CHALLENGE_TEMPLATES.map(c => (
                <View key={c.id} style={styles.templateCard}>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Text style={{ fontSize: 28, marginRight: 12 }}>{c.icon}</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: colors.textPrimary, fontWeight: '700' }}>{c.title}</Text>
                      <Text style={{ color: colors.textSecondary, fontSize: 12, marginTop: 2 }}>{c.description}</Text>
                    </View>
                    <Button
                      title={joining === c.id ? '...' : 'Join'}
                      onPress={() => joinChallenge(c)}
                      style={{ paddingHorizontal: 12 }}
                    />
                  </View>
                </View>
              ))}
            </ScrollView>
            <Button title="Close" onPress={() => setShowModal(false)} variant="ghost" fullWidth style={{ marginTop: 12 }} />
          </View>
        </View>
      </Modal>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, borderBottomWidth: 1, borderColor: colors.border },
  back: { fontSize: 24, color: colors.textPrimary },
  title: { color: colors.textPrimary, fontSize: 18, fontWeight: '700' },
  sectionTitle: { color: colors.textPrimary, fontWeight: '700', fontSize: 14, marginBottom: 12 },
  challengeCard: { backgroundColor: colors.surface, borderRadius: 12, padding: 16, marginBottom: 12 },
  challengeHeader: { flexDirection: 'row', alignItems: 'center' },
  challengeTitle: { color: colors.textPrimary, fontWeight: '700' },
  challengeDesc: { color: colors.textSecondary, fontSize: 12, marginTop: 2 },
  challengePct: { color: colors.primary, fontWeight: '700', fontSize: 18 },
  emptyState: { alignItems: 'center', marginTop: 60 },
  emptyTitle: { color: colors.textPrimary, fontSize: 18, fontWeight: '700', marginTop: 16 },
  emptyDesc: { color: colors.textSecondary, textAlign: 'center', marginTop: 8 },
  leaderCard: { backgroundColor: colors.surface, borderRadius: 12, padding: 16, marginTop: 8 },
  leaderRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderColor: colors.border },
  leaderName: { flex: 1, color: colors.textPrimary, marginLeft: 12, fontWeight: '600' },
  leaderPoints: { color: colors.primary, fontWeight: '700' },
  templateCard: { backgroundColor: colors.surface, borderRadius: 10, padding: 12, marginBottom: 8 },
})
