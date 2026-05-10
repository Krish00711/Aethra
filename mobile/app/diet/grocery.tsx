import React, { useEffect, useState, useCallback, useMemo } from 'react'
import {
  View, Text, StyleSheet, TouchableOpacity, SectionList,
  ActivityIndicator, StatusBar, Clipboard, Platform,
} from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { useRouter } from 'expo-router'
import dietService from '../../src/services/dietService'
import colors from '../../src/theme/colors'

// ─── Types ────────────────────────────────────────────────────────────────────

interface GroceryItem {
  item: string
  quantity: string
  estimatedCost: number
  category: string
}

interface Section {
  title: string
  icon: string
  data: GroceryItem[]
}

// ─── Constants ────────────────────────────────────────────────────────────────

const STORAGE_KEY = 'aethra_grocery_checked'

// Canonical category order + display metadata
const CATEGORY_META: Record<string, { icon: string; label: string; order: number }> = {
  grains:      { icon: '🌾', label: 'Grains & Staples',       order: 0 },
  proteins:    { icon: '🥩', label: 'Proteins',               order: 1 },
  vegetables:  { icon: '🥦', label: 'Vegetables',             order: 2 },
  dairy:       { icon: '🥛', label: 'Dairy',                  order: 3 },
  fruits:      { icon: '🍎', label: 'Fruits',                 order: 4 },
  spices:      { icon: '🧂', label: 'Spices & Condiments',    order: 5 },
  oils:        { icon: '🫙', label: 'Oils & Miscellaneous',   order: 6 },
  other:       { icon: '🛒', label: 'Other',                  order: 7 },
}

function getCategoryMeta(key: string) {
  return CATEGORY_META[key.toLowerCase()] ?? { icon: '🛒', label: key, order: 99 }
}

// ─── Toast ────────────────────────────────────────────────────────────────────

function Toast({ visible, message }: { visible: boolean; message: string }) {
  if (!visible) return null
  return (
    <View style={toastStyles.wrap} pointerEvents="none">
      <Text style={toastStyles.text}>{message}</Text>
    </View>
  )
}
const toastStyles = StyleSheet.create({
  wrap: {
    position: 'absolute', bottom: 90, left: 32, right: 32,
    backgroundColor: colors.primary, borderRadius: 12,
    paddingVertical: 12, paddingHorizontal: 20,
    alignItems: 'center', zIndex: 999,
  },
  text: { color: '#fff', fontWeight: '700', fontSize: 14 },
})

// ─── Main Screen ──────────────────────────────────────────────────────────────

export default function GroceryScreen() {
  const router = useRouter()

  const [sections, setSections]       = useState<Section[]>([])
  const [allItems, setAllItems]       = useState<GroceryItem[]>([])
  const [checked, setChecked]         = useState<Set<string>>(new Set())
  const [collapsed, setCollapsed]     = useState<Set<string>>(new Set())
  const [loading, setLoading]         = useState(true)
  const [hasPlan, setHasPlan]         = useState(true)
  const [toastMsg, setToastMsg]       = useState('')
  const [toastVisible, setToastVisible] = useState(false)

  // ── Load checked state from AsyncStorage ───────────────────────────────────
  const loadChecked = useCallback(async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY)
      if (raw) setChecked(new Set(JSON.parse(raw)))
    } catch { /* ignore */ }
  }, [])

  const saveChecked = useCallback(async (next: Set<string>) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify([...next]))
    } catch { /* ignore */ }
  }, [])

  // ── Fetch grocery list ─────────────────────────────────────────────────────
  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const res = await dietService.getGroceryList() as any

      // Backend returns: { success, message, data: { groceryList: { grains: [...], ... } } }
      // Unwrap all possible nesting levels
      let raw = res
      if (raw?.data) raw = raw.data
      if (raw?.groceryList) raw = raw.groceryList

      let grouped: Record<string, GroceryItem[]> = {}

      if (Array.isArray(raw)) {
        // Flat array of items
        raw
          .filter((item: any) => item != null && typeof item === 'object' && item.item)
          .forEach((item: GroceryItem) => {
            const cat = item.category || 'other'
            if (!grouped[cat]) grouped[cat] = []
            grouped[cat].push(item)
          })
      } else if (raw && typeof raw === 'object') {
        // Already grouped: { grains: [...], proteins: [...] }
        Object.entries(raw).forEach(([cat, items]) => {
          if (!Array.isArray(items)) return
          const validItems = items.filter(
            (item: any) => item != null && typeof item === 'object' && item.item
          ) as GroceryItem[]
          if (validItems.length > 0) {
            grouped[cat] = validItems
          }
        })
      }

      const flat: GroceryItem[] = Object.values(grouped).flat()
      setAllItems(flat)

      const built: Section[] = Object.entries(grouped)
        .map(([key, items]) => {
          const meta = getCategoryMeta(key)
          return { title: key, icon: meta.icon, label: meta.label, order: meta.order, data: items } as any
        })
        .sort((a: any, b: any) => a.order - b.order)
        .map(({ title, icon, label, data }: any) => ({ title, icon, label, data }))

      setSections(built)
      setHasPlan(flat.length > 0)
    } catch (e: any) {
      if (e?.status === 404 || e?.message?.includes('No active')) {
        setHasPlan(false)
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadChecked()
    fetchData()
  }, [])

  // ── Toggle checked ─────────────────────────────────────────────────────────
  const toggleItem = useCallback((itemName: string) => {
    setChecked((prev) => {
      const next = new Set(prev)
      next.has(itemName) ? next.delete(itemName) : next.add(itemName)
      saveChecked(next)
      return next
    })
  }, [saveChecked])

  // ── Toggle section collapse ────────────────────────────────────────────────
  const toggleSection = useCallback((title: string) => {
    setCollapsed((prev) => {
      const next = new Set(prev)
      next.has(title) ? next.delete(title) : next.add(title)
      return next
    })
  }, [])

  // ── Derived values ─────────────────────────────────────────────────────────
  const totalCost = useMemo(
    () => allItems.reduce((s, i) => s + (i.estimatedCost || 0), 0),
    [allItems]
  )

  const remainingCount = useMemo(
    () => allItems.filter((i) => !checked.has(i.item)).length,
    [allItems, checked]
  )

  // ── Share list ─────────────────────────────────────────────────────────────
  const handleShare = useCallback(() => {
    const lines = ['Aethra Grocery List', '']
    sections.forEach(({ label, data }: any) => {
      const names = data.map((i: GroceryItem) => `${i.item} ${i.quantity || ''}`).join(', ')
      lines.push(`${label}: ${names}`)
    })
    lines.push('')
    lines.push(`Total: ₹${totalCost.toFixed(0)}`)

    const text = lines.join('\n')
    Clipboard.setString(text)

    setToastMsg('List copied to clipboard! 📋')
    setToastVisible(true)
    setTimeout(() => setToastVisible(false), 2500)
  }, [sections, totalCost])

  // ── Render item ────────────────────────────────────────────────────────────
  const renderItem = useCallback(({ item }: { item: GroceryItem }) => {
    const isChecked = checked.has(item.item)
    return (
      <TouchableOpacity
        style={[styles.itemRow, isChecked && styles.itemRowChecked]}
        onPress={() => toggleItem(item.item)}
        activeOpacity={0.75}
      >
        <View style={[styles.checkbox, isChecked && styles.checkboxChecked]}>
          {isChecked && <Text style={styles.checkmark}>✓</Text>}
        </View>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={[styles.itemName, isChecked && styles.itemNameChecked]}>
            {item.item}
          </Text>
          {!!item.quantity && (
            <Text style={styles.itemQty}>{item.quantity}</Text>
          )}
          {isChecked && (
            <Text style={styles.itemCheckedHint}>Tap to uncheck</Text>
          )}
        </View>
        {(item.estimatedCost ?? 0) > 0 && (
          <Text style={[styles.itemCost, isChecked && { color: colors.textMuted }]}>
            ₹{(item.estimatedCost ?? 0).toFixed(0)}
          </Text>
        )}
      </TouchableOpacity>
    )
  }, [checked, toggleItem])

  // ── Render section header ──────────────────────────────────────────────────
  const renderSectionHeader = useCallback(({ section }: { section: any }) => {
    const meta = getCategoryMeta(section.title)
    const isCollapsed = collapsed.has(section.title)
    const sectionCost = section.data.reduce((s: number, i: GroceryItem) => s + (i?.estimatedCost ?? 0), 0)
    const checkedInSection = section.data.filter((i: GroceryItem) => checked.has(i.item)).length

    return (
      <TouchableOpacity
        style={styles.sectionHeader}
        onPress={() => toggleSection(section.title)}
        activeOpacity={0.8}
      >
        <Text style={styles.sectionIcon}>{meta.icon}</Text>
        <View style={{ flex: 1 }}>
          <Text style={styles.sectionTitle}>{meta.label}</Text>
          <Text style={styles.sectionMeta}>
            {checkedInSection}/{section.data.length} done · ₹{sectionCost.toFixed(0)}
          </Text>
        </View>
        <Text style={styles.chevron}>{isCollapsed ? '›' : '▾'}</Text>
      </TouchableOpacity>
    )
  }, [collapsed, checked, toggleSection])

  // Sections with collapsed items hidden
  const visibleSections = useMemo(
    () => sections.map((s) => ({
      ...s,
      data: collapsed.has(s.title) ? [] : s.data,
    })),
    [sections, collapsed]
  )

  // ── Loading ────────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <StatusBar barStyle="light-content" />
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={{ color: colors.textMuted, marginTop: 12 }}>Loading grocery list…</Text>
      </View>
    )
  }

  // ── No plan ────────────────────────────────────────────────────────────────
  if (!hasPlan) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="light-content" />
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Text style={styles.backText}>←</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>🛒 Grocery List</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={styles.emptyWrap}>
          <Text style={styles.emptyIcon}>🥗</Text>
          <Text style={styles.emptyTitle}>No grocery list yet</Text>
          <Text style={styles.emptySub}>Generate a meal plan first to get your weekly grocery list</Text>
        </View>
      </View>
    )
  }

  // ── Main render ────────────────────────────────────────────────────────────
  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* ── Header ── */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <View style={{ alignItems: 'center' }}>
          <Text style={styles.headerTitle}>🛒 Grocery List</Text>
          <Text style={styles.headerSub}>For your weekly meal plan</Text>
        </View>
        <View style={styles.totalBadge}>
          <Text style={styles.totalBadgeText}>₹{totalCost.toFixed(0)}</Text>
          <Text style={styles.totalBadgeSub}>/week</Text>
        </View>
      </View>

      {/* ── List ── */}
      <SectionList
        sections={visibleSections}
        keyExtractor={(item, i) => `${item.item}-${i}`}
        renderItem={renderItem}
        renderSectionHeader={renderSectionHeader}
        stickySectionHeadersEnabled
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        ListFooterComponent={<View style={{ height: 120 }} />}
      />

      {/* ── Bottom bar ── */}
      <View style={styles.bottomBar}>
        <View style={styles.remainingWrap}>
          <Text style={styles.remainingText}>
            {remainingCount > 0
              ? `✓ ${remainingCount} item${remainingCount !== 1 ? 's' : ''} remaining`
              : '🎉 All items checked!'}
          </Text>
        </View>
        <TouchableOpacity style={styles.shareBtn} onPress={handleShare} activeOpacity={0.85}>
          <Text style={styles.shareBtnText}>Share List</Text>
        </TouchableOpacity>
      </View>

      <Toast visible={toastVisible} message={toastMsg} />
    </View>
  )
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },

  // Header
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingTop: 52, paddingBottom: 14,
    borderBottomWidth: 1, borderBottomColor: colors.border,
    backgroundColor: colors.background,
  },
  backBtn: { width: 40, height: 40, justifyContent: 'center' },
  backText: { fontSize: 22, color: colors.textPrimary },
  headerTitle: { fontSize: 17, fontWeight: '800', color: colors.textPrimary },
  headerSub: { fontSize: 11, color: colors.textMuted, marginTop: 2 },
  totalBadge: { alignItems: 'flex-end' },
  totalBadgeText: { fontSize: 16, fontWeight: '800', color: colors.primary },
  totalBadgeSub: { fontSize: 10, color: colors.textMuted },

  // List
  listContent: { paddingHorizontal: 16, paddingTop: 8 },

  // Section header
  sectionHeader: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.background,
    paddingVertical: 12, paddingHorizontal: 4,
    borderBottomWidth: 1, borderBottomColor: colors.border,
    marginTop: 8,
  },
  sectionIcon: { fontSize: 20, marginRight: 10 },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: colors.textPrimary },
  sectionMeta: { fontSize: 11, color: colors.textMuted, marginTop: 2 },
  chevron: { fontSize: 18, color: colors.textMuted, marginLeft: 8 },

  // Item row
  itemRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.surface, borderRadius: 10,
    padding: 12, marginTop: 6,
  },
  itemRowChecked: { opacity: 0.55 },
  checkbox: {
    width: 22, height: 22, borderRadius: 11,
    borderWidth: 2, borderColor: colors.primary,
    alignItems: 'center', justifyContent: 'center',
  },
  checkboxChecked: { backgroundColor: colors.primary, borderColor: colors.primary },
  checkmark: { color: '#fff', fontSize: 12, fontWeight: '800' },
  itemName: { fontSize: 14, fontWeight: '600', color: colors.textPrimary },
  itemNameChecked: { textDecorationLine: 'line-through', color: colors.textMuted },
  itemQty: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  itemCheckedHint: { fontSize: 10, color: colors.textMuted, marginTop: 2, fontStyle: 'italic' },
  itemCost: { fontSize: 13, fontWeight: '700', color: colors.primary },

  // Empty state
  emptyWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  emptyIcon: { fontSize: 56, marginBottom: 16 },
  emptyTitle: { fontSize: 20, fontWeight: '800', color: colors.textPrimary, marginBottom: 8 },
  emptySub: { fontSize: 14, color: colors.textSecondary, textAlign: 'center', lineHeight: 22 },

  // Bottom bar
  bottomBar: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.surface,
    borderTopWidth: 1, borderTopColor: colors.border,
    paddingHorizontal: 16, paddingVertical: 14,
    paddingBottom: Platform.OS === 'ios' ? 28 : 14,
  },
  remainingWrap: { flex: 1 },
  remainingText: { fontSize: 13, fontWeight: '700', color: colors.textPrimary },
  shareBtn: {
    backgroundColor: colors.primary, borderRadius: 10,
    paddingVertical: 10, paddingHorizontal: 20,
  },
  shareBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
})
