import React, { useEffect, useState } from 'react'
import { View, Text, StyleSheet, TouchableOpacity, FlatList } from 'react-native'
import colors from '../../src/theme/colors'
import Button from '../../src/components/ui/Button'
import socialService from '../../src/services/socialService'

export default function MatchScreen() {
  const [filters, setFilters] = useState({ goal: true, level: false, weight: false })
  const [loading, setLoading] = useState(true)
  const [cards, setCards] = useState<any[]>([])

  useEffect(() => {
    let mounted = true
    ;(async () => {
      try {
        const res = await socialService.findMatches()
        if (!mounted) return
        setCards(res || [])
      } catch (e) {
        console.warn('matches failed', e)
      } finally {
        setLoading(false)
      }
    })()
    return () => {
      mounted = false
    }
  }, [])

  const toggleFilter = (key: 'goal' | 'level' | 'weight') => setFilters((f) => ({ ...f, [key]: !f[key] }))

  const respond = async (id: string, decision: 'accepted' | 'declined') => {
    try {
      await socialService.respondToMatch(id, decision)
      setCards((c) => c.filter((x) => x.id !== id))
    } catch (e) {
      console.warn('respond failed', e)
    }
  }

  const renderCard = ({ item }: any) => (
    <View style={styles.card}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Text style={{ fontSize: 44, marginRight: 12 }}>{item.avatar || '🧑'}</Text>
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.textPrimary, fontWeight: '700' }}>{item.name}</Text>
          <Text style={{ color: colors.textSecondary }}>{item.city || ''}</Text>
          <View style={{ flexDirection: 'row', marginTop: 8 }}>
            <Text style={styles.badge}>{item.goal || 'Same goal'}</Text>
            <Text style={[styles.badge, { marginLeft: 8 }]}>{item.level || 'Intermediate'}</Text>
          </View>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={{ color: '#2ecc71', fontWeight: '700' }}>{item.score || '87% Match'}</Text>
          <Text style={{ color: colors.textSecondary, fontSize: 12, marginTop: 8 }}>{item.reason || 'Same goal • Similar level'}</Text>
        </View>
      </View>
      <View style={{ flexDirection: 'row', marginTop: 12 }}>
        <Button title="Connect 💪" onPress={() => respond(item.id, 'accepted')} />
        <Button title="Skip" onPress={() => respond(item.id, 'declined')} variant="ghost" style={{ marginLeft: 8 }} />
      </View>
    </View>
  )

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Find Fitness Buddies</Text>
        <Text style={styles.subtitle}>Matched by goal and fitness level</Text>
      </View>

      <View style={styles.filterRow}>
        <TouchableOpacity onPress={() => toggleFilter('goal')} style={[styles.filterChip, filters.goal ? { backgroundColor: colors.primary } : {}]}>
          <Text style={{ color: filters.goal ? '#fff' : colors.textPrimary }}>Same Goal</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => toggleFilter('level')} style={[styles.filterChip, filters.level ? { backgroundColor: colors.primary } : {}]}>
          <Text style={{ color: filters.level ? '#fff' : colors.textPrimary }}>Same Level</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => toggleFilter('weight')} style={[styles.filterChip, filters.weight ? { backgroundColor: colors.primary } : {}]}>
          <Text style={{ color: filters.weight ? '#fff' : colors.textPrimary }}>Similar Weight</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={{ padding: 16 }}>
          {Array.from({ length: 3 }).map((_, i) => (
            <View key={i} style={[styles.card, { opacity: 0.4, height: 120, marginBottom: 12 }]} />
          ))}
        </View>
      ) : cards.length === 0 ? (
        <View style={{ padding: 16, alignItems: 'center' }}>
          <Text style={{ color: colors.textSecondary }}>No matches found yet 🤔</Text>
          <Text style={{ color: colors.textSecondary, marginTop: 8 }}>Complete your profile for better matches</Text>
          <Button title="Refresh Matches" onPress={() => { setLoading(true); socialService.findMatches().then((r) => { setCards(r); setLoading(false) }) }} style={{ marginTop: 12 }} />
        </View>
      ) : (
        <FlatList data={cards} keyExtractor={(i) => i.id} renderItem={renderCard} contentContainerStyle={{ padding: 16 }} />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { padding: 16, borderBottomWidth: 1, borderColor: colors.border },
  title: { fontSize: 18, fontWeight: '700', color: colors.textPrimary },
  subtitle: { color: colors.textSecondary, marginTop: 4 },
  filterRow: { flexDirection: 'row', padding: 12, justifyContent: 'space-around' },
  filterChip: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 20, backgroundColor: colors.surface },
  card: { backgroundColor: colors.surface, padding: 12, borderRadius: 12, marginBottom: 12 },
  badge: { backgroundColor: colors.surfaceHighlight, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, fontSize: 12 },
})

