import React, { useState, useRef, useCallback, useEffect } from 'react'
import {
  View, Text, StyleSheet, TouchableOpacity, TextInput,
  FlatList, KeyboardAvoidingView, Platform, Modal,
  ActivityIndicator, ScrollView,
} from 'react-native'
import { StatusBar } from 'expo-status-bar'
import { useRouter, useLocalSearchParams } from 'expo-router'
import { useAuthStore } from '../../src/store'
import { useDietStore } from '../../src/store'
import dietService from '../../src/services/dietService'
import colors from '../../src/theme/colors'

// ─── Types ────────────────────────────────────────────────────────────────────

interface FoodItem {
  id?: string
  name: string
  calories: number   // per serving
  protein: number
  carbs: number
  fat: number
  servingSize?: number
  unit?: string
  cuisine?: string
  isCustom?: boolean
}

interface LoggedFood extends FoodItem {
  quantity: number
}

// ─── Constants ────────────────────────────────────────────────────────────────

const MEAL_TYPES = [
  { key: 'all', label: 'All', icon: '🍽️' },
  { key: 'breakfast', label: 'Breakfast', icon: '🌅' },
  { key: 'lunch', label: 'Lunch', icon: '☀️' },
  { key: 'dinner', label: 'Dinner', icon: '🌙' },
  { key: 'snack', label: 'Snack', icon: '🍎' },
]

const UNITS = ['g', 'ml', 'piece', 'bowl', 'cup', 'serving']

// ─── Helpers ──────────────────────────────────────────────────────────────────

function scaledMacro(base: number, qty: number): number {
  return Math.round(base * qty * 10) / 10
}

function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(t)
  }, [value, delay])
  return debounced
}

// ─── Toast ────────────────────────────────────────────────────────────────────

function Toast({ visible, message }: { visible: boolean; message: string }) {
  if (!visible) return null
  return (
    <View style={toastStyles.container} pointerEvents="none">
      <Text style={toastStyles.text}>{message}</Text>
    </View>
  )
}

const toastStyles = StyleSheet.create({
  container: {
    position: 'absolute', bottom: 100, left: 32, right: 32,
    backgroundColor: colors.success, borderRadius: 12,
    paddingVertical: 12, paddingHorizontal: 20, alignItems: 'center',
    zIndex: 999,
  },
  text: { color: '#fff', fontWeight: '700', fontSize: 15 },
})

// ─── Custom Food Form ─────────────────────────────────────────────────────────

function CustomFoodForm({
  visible, onClose, onAdd,
}: {
  visible: boolean
  onClose: () => void
  onAdd: (food: FoodItem) => void
}) {
  const [name, setName]         = useState('')
  const [calories, setCalories] = useState('')
  const [protein, setProtein]   = useState('')
  const [carbs, setCarbs]       = useState('')
  const [fat, setFat]           = useState('')
  const [serving, setServing]   = useState('1')
  const [unit, setUnit]         = useState('serving')
  const [error, setError]       = useState('')

  const reset = () => {
    setName(''); setCalories(''); setProtein('')
    setCarbs(''); setFat(''); setServing('1'); setUnit('serving'); setError('')
  }

  const handleAdd = () => {
    if (!name.trim()) { setError('Food name is required'); return }
    if (!calories || isNaN(Number(calories))) { setError('Enter valid calories'); return }
    onAdd({
      name: name.trim(),
      calories: Number(calories),
      protein: Number(protein) || 0,
      carbs: Number(carbs) || 0,
      fat: Number(fat) || 0,
      servingSize: Number(serving) || 1,
      unit,
      isCustom: true,
    })
    reset()
    onClose()
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={customStyles.overlay}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ width: '100%' }}>
          <View style={customStyles.sheet}>
            <View style={customStyles.handle} />
            <Text style={customStyles.title}>Add Custom Food</Text>

            {!!error && <Text style={customStyles.error}>{error}</Text>}

            <TextInput
              style={customStyles.input}
              placeholder="Food name *"
              placeholderTextColor={colors.textMuted}
              value={name}
              onChangeText={setName}
            />

            <View style={customStyles.row}>
              <TextInput
                style={[customStyles.input, { flex: 1, marginRight: 8 }]}
                placeholder="Calories"
                placeholderTextColor={colors.textMuted}
                value={calories}
                onChangeText={setCalories}
                keyboardType="numeric"
              />
              <TextInput
                style={[customStyles.input, { flex: 1 }]}
                placeholder="Protein (g)"
                placeholderTextColor={colors.textMuted}
                value={protein}
                onChangeText={setProtein}
                keyboardType="numeric"
              />
            </View>

            <View style={customStyles.row}>
              <TextInput
                style={[customStyles.input, { flex: 1, marginRight: 8 }]}
                placeholder="Carbs (g)"
                placeholderTextColor={colors.textMuted}
                value={carbs}
                onChangeText={setCarbs}
                keyboardType="numeric"
              />
              <TextInput
                style={[customStyles.input, { flex: 1 }]}
                placeholder="Fat (g)"
                placeholderTextColor={colors.textMuted}
                value={fat}
                onChangeText={setFat}
                keyboardType="numeric"
              />
            </View>

            <View style={customStyles.row}>
              <TextInput
                style={[customStyles.input, { flex: 1, marginRight: 8 }]}
                placeholder="Serving size"
                placeholderTextColor={colors.textMuted}
                value={serving}
                onChangeText={setServing}
                keyboardType="numeric"
              />
              {/* Unit picker */}
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flex: 1 }}>
                {UNITS.map((u) => (
                  <TouchableOpacity
                    key={u}
                    onPress={() => setUnit(u)}
                    style={[customStyles.unitChip, unit === u && customStyles.unitChipActive]}
                  >
                    <Text style={[customStyles.unitChipText, unit === u && { color: '#fff' }]}>{u}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            <View style={customStyles.btnRow}>
              <TouchableOpacity style={customStyles.cancelBtn} onPress={() => { reset(); onClose() }}>
                <Text style={customStyles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={customStyles.addBtn} onPress={handleAdd}>
                <Text style={customStyles.addBtnText}>Add to Log</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  )
}

const customStyles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: '#00000088', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: colors.surface, borderTopLeftRadius: 20, borderTopRightRadius: 20,
    padding: 20, paddingBottom: 36,
  },
  handle: { width: 40, height: 4, backgroundColor: colors.border, borderRadius: 2, alignSelf: 'center', marginBottom: 16 },
  title: { fontSize: 18, fontWeight: '800', color: colors.textPrimary, marginBottom: 16 },
  error: { color: colors.error, fontSize: 13, marginBottom: 10 },
  input: {
    backgroundColor: colors.surfaceHighlight, color: colors.textPrimary,
    borderRadius: 10, padding: 12, fontSize: 14, marginBottom: 10,
  },
  row: { flexDirection: 'row', marginBottom: 0 },
  unitChip: {
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20,
    backgroundColor: colors.surfaceHighlight, marginRight: 6, marginBottom: 10,
  },
  unitChipActive: { backgroundColor: colors.primary },
  unitChipText: { color: colors.textSecondary, fontSize: 12, fontWeight: '600' },
  btnRow: { flexDirection: 'row', gap: 10, marginTop: 8 },
  cancelBtn: {
    flex: 1, paddingVertical: 13, borderRadius: 12,
    backgroundColor: colors.surfaceHighlight, alignItems: 'center',
  },
  cancelBtnText: { color: colors.textSecondary, fontWeight: '700' },
  addBtn: {
    flex: 1, paddingVertical: 13, borderRadius: 12,
    backgroundColor: colors.primary, alignItems: 'center',
  },
  addBtnText: { color: '#fff', fontWeight: '700' },
})

// ─── Main Screen ──────────────────────────────────────────────────────────────

export default function DietLogScreen() {
  const router = useRouter()
  const params = useLocalSearchParams<{ mealType?: string }>()
  const user = useAuthStore((s: any) => s.user)
  const setTodaysLog = useDietStore((s: any) => s.setTodaysLog)

  // Resolve initial meal type from params
  const initialMealType = MEAL_TYPES.find((m) => m.key === params.mealType)?.key ?? 'all'

  // ── State ──────────────────────────────────────────────────────────────────
  const [selectedMealType, setSelectedMealType] = useState(initialMealType)
  const [searchQuery, setSearchQuery] = useState('')
  const [allFoods, setAllFoods] = useState<FoodItem[]>([])
  const [displayedFoods, setDisplayedFoods] = useState<FoodItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [selectedFoods, setSelectedFoods] = useState<LoggedFood[]>([])
  const [showCustomForm, setShowCustomForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [toastVisible, setToastVisible] = useState(false)

  // ── Load ALL foods on mount ────────────────────────────────────────────────
  useEffect(() => {
    let cancelled = false
    setIsLoading(true)
    dietService.searchFoods('', user?.dietType)
      .then((res: any) => {
        if (!cancelled) {
          const items: FoodItem[] = Array.isArray(res) ? res : (res?.foods ?? res?.data ?? [])
          setAllFoods(items)
          setDisplayedFoods(items)
        }
      })
      .catch(() => { if (!cancelled) setAllFoods([]) })
      .finally(() => { if (!cancelled) setIsLoading(false) })
    return () => { cancelled = true }
  }, [])

  // ── Filter whenever mealType or searchQuery changes ────────────────────────
  useEffect(() => {
    let filtered = [...allFoods]

    // Filter by meal type
    if (selectedMealType !== 'all') {
      filtered = filtered.filter((food: any) => {
        const suitability: string[] = food.mealSuitability ?? []
        const category: string = food.category ?? ''

        if (selectedMealType === 'breakfast') {
          return suitability.includes('breakfast') || category === 'breakfast'
        }
        if (selectedMealType === 'lunch') {
          return suitability.includes('lunch') || category === 'lunch'
        }
        if (selectedMealType === 'dinner') {
          return suitability.includes('dinner') || category === 'dinner'
        }
        if (selectedMealType === 'snack') {
          return suitability.includes('snack') || category === 'snack'
        }
        return true
      })
    }

    // Filter by search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      filtered = filtered.filter((food) => food.name.toLowerCase().includes(q))
    }

    setDisplayedFoods(filtered)
  }, [selectedMealType, searchQuery, allFoods])

  // ── Add / remove food ──────────────────────────────────────────────────────
  const addFood = useCallback((food: FoodItem) => {
    setSelectedFoods((prev) => {
      const exists = prev.findIndex((f) => f.name === food.name)
      if (exists !== -1) return prev  // already added
      return [...prev, { ...food, quantity: 1 }]
    })
  }, [])

  const removeFood = useCallback((name: string) => {
    setSelectedFoods((prev) => prev.filter((f) => f.name !== name))
  }, [])

  const changeQty = useCallback((name: string, delta: number) => {
    setSelectedFoods((prev) =>
      prev.map((f) =>
        f.name === name
          ? { ...f, quantity: Math.max(0.5, Math.round((f.quantity + delta) * 2) / 2) }
          : f
      )
    )
  }, [])

  // ── Totals ─────────────────────────────────────────────────────────────────
  const totals = selectedFoods.reduce(
    (acc, f) => ({
      cal: acc.cal + scaledMacro(f.calories, f.quantity),
      p:   acc.p   + scaledMacro(f.protein,  f.quantity),
      c:   acc.c   + scaledMacro(f.carbs,    f.quantity),
      fat: acc.fat + scaledMacro(f.fat,      f.quantity),
    }),
    { cal: 0, p: 0, c: 0, fat: 0 }
  )

  // ── Save ───────────────────────────────────────────────────────────────────
  const handleSave = async () => {
    if (!selectedFoods.length) return
    setSaving(true)
    try {
      // 'all' is a UI-only filter — map it to 'lunch' as default for logging
      const mealTypeToLog = selectedMealType === 'all' ? 'lunch' : selectedMealType

      await dietService.logMeal({
        mealType: mealTypeToLog,
        time: new Date().toISOString(),
        foods: selectedFoods.map((f) => ({
          foodName: f.name,
          quantity: f.quantity,
          unit: f.unit ?? 'serving',
          calories: scaledMacro(f.calories, f.quantity),
          protein:  scaledMacro(f.protein,  f.quantity),
          carbs:    scaledMacro(f.carbs,    f.quantity),
          fat:      scaledMacro(f.fat,      f.quantity),
        })),
      })
      try {
        const log = await dietService.getTodaysLog()
        setTodaysLog(log)
      } catch { /* non-critical */ }

      setToastVisible(true)
      setTimeout(() => {
        setToastVisible(false)
        router.back()
      }, 1500)
    } catch (e: any) {
      console.error('Log meal failed:', e?.message)
    } finally {
      setSaving(false)
    }
  }

  // ── Render helpers ─────────────────────────────────────────────────────────
  const renderSearchResult = ({ item }: { item: FoodItem }) => {
    const alreadyAdded = selectedFoods.some((f) => f.name === item.name)
    return (
      <View style={styles.resultRow}>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text style={styles.resultName}>{item.name}</Text>
            {item.cuisine && (
              <View style={styles.cuisineTag}>
                <Text style={styles.cuisineTagText}>{item.cuisine}</Text>
              </View>
            )}
          </View>
          <Text style={styles.resultMeta}>
            {item.calories} kcal · {item.protein}g P
            {item.servingSize ? ` · per ${item.servingSize}${item.unit ?? 'g'}` : ''}
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.addBtn, alreadyAdded && styles.addBtnDone]}
          onPress={() => !alreadyAdded && addFood(item)}
          activeOpacity={0.75}
        >
          <Text style={styles.addBtnText}>{alreadyAdded ? '✓' : '+'}</Text>
        </TouchableOpacity>
      </View>
    )
  }

  const renderSelectedFood = ({ item }: { item: LoggedFood }) => (
    <View style={styles.selectedRow}>
      <View style={{ flex: 1 }}>
        <Text style={styles.selectedName}>{item.name}</Text>
        <Text style={styles.selectedMeta}>
          {scaledMacro(item.calories, item.quantity)} kcal
          {item.unit ? ` · ${item.unit}` : ''}
        </Text>
      </View>
      <View style={styles.stepperRow}>
        <TouchableOpacity style={styles.stepperBtn} onPress={() => changeQty(item.name, -0.5)}>
          <Text style={styles.stepperBtnText}>−</Text>
        </TouchableOpacity>
        <Text style={styles.stepperValue}>{item.quantity}</Text>
        <TouchableOpacity style={styles.stepperBtn} onPress={() => changeQty(item.name, 0.5)}>
          <Text style={styles.stepperBtnText}>+</Text>
        </TouchableOpacity>
      </View>
      <TouchableOpacity onPress={() => removeFood(item.name)} style={styles.removeBtn}>
        <Text style={styles.removeBtnText}>×</Text>
      </TouchableOpacity>
    </View>
  )

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar style="light" backgroundColor="#000000" />

      {/* ── Header ── */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Log Food</Text>
        <View style={{ width: 40 }} />
      </View>

      <FlatList
        data={displayedFoods}
        keyExtractor={(item, i) => item.id ?? `${item.name}-${i}`}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}

        ListHeaderComponent={
          <>
            {/* ── Meal type pills ── */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.mealTypeScroll}
              contentContainerStyle={{ paddingHorizontal: 16 }}
            >
              {MEAL_TYPES.map((m) => (
                <TouchableOpacity
                  key={m.key}
                  style={[styles.mealPill, selectedMealType === m.key && styles.mealPillActive]}
                  onPress={() => setSelectedMealType(m.key)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.mealPillIcon}>{m.icon}</Text>
                  <Text style={[styles.mealPillText, selectedMealType === m.key && { color: '#fff' }]}>
                    {m.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 8, marginHorizontal: 16 }}>
              {displayedFoods.length} foods available
            </Text>

            {/* ── Search bar ── */}
            <View style={styles.searchBar}>
              <Text style={styles.searchIcon}>🔍</Text>
              <TextInput
                style={styles.searchInput}
                placeholder="Search Indian foods..."
                placeholderTextColor={colors.textMuted}
                value={searchQuery}
                onChangeText={setSearchQuery}
                returnKeyType="search"
                autoCorrect={false}
              />
              {!!searchQuery && (
                <TouchableOpacity onPress={() => setSearchQuery('')}>
                  <Text style={{ color: colors.textMuted, fontSize: 18, marginLeft: 8 }}>×</Text>
                </TouchableOpacity>
              )}
            </View>

            {/* ── Search results header / empty state ── */}
            {searchQuery.trim() && displayedFoods.length === 0 && (
              <View style={styles.noResultsCard}>
                <Text style={styles.noResultsText}>No results for "{searchQuery}"</Text>
                <TouchableOpacity
                  style={styles.customFoodBtn}
                  onPress={() => setShowCustomForm(true)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.customFoodBtnText}>+ Add custom food</Text>
                </TouchableOpacity>
              </View>
            )}

            {displayedFoods.length > 0 && (
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Search Results</Text>
                <TouchableOpacity onPress={() => setShowCustomForm(true)}>
                  <Text style={styles.customFoodLink}>+ Custom</Text>
                </TouchableOpacity>
              </View>
            )}
          </>
        }

        renderItem={renderSearchResult}

        ListFooterComponent={
          <>
            {/* ── Selected foods ── */}
            {selectedFoods.length > 0 && (
              <View style={styles.selectedSection}>
                <Text style={styles.sectionTitle}>Selected Foods</Text>
                <FlatList
                  data={selectedFoods}
                  keyExtractor={(item, i) => `sel-${item.name}-${i}`}
                  renderItem={renderSelectedFood}
                  scrollEnabled={false}
                />

                {/* Totals */}
                <View style={styles.totalsCard}>
                  <Text style={styles.totalsText}>
                    Total: {Math.round(totals.cal)} kcal | {Math.round(totals.p)}g P | {Math.round(totals.c)}g C | {Math.round(totals.fat)}g F
                  </Text>
                </View>

                {/* Save button */}
                <TouchableOpacity
                  style={[styles.saveBtn, saving && { opacity: 0.7 }]}
                  onPress={handleSave}
                  disabled={saving}
                  activeOpacity={0.85}
                >
                  {saving
                    ? <ActivityIndicator color="#fff" />
                    : <Text style={styles.saveBtnText}>Save Meal Log</Text>
                  }
                </TouchableOpacity>
              </View>
            )}

            {/* Spacer */}
            <View style={{ height: 60 }} />
          </>
        }
      />

      {/* ── Custom food form ── */}
      <CustomFoodForm
        visible={showCustomForm}
        onClose={() => setShowCustomForm(false)}
        onAdd={addFood}
      />

      {/* ── Toast ── */}
      <Toast visible={toastVisible} message="Meal logged! 🎉" />
    </KeyboardAvoidingView>
  )
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  listContent: { paddingBottom: 20 },

  // Header
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingTop: 52, paddingBottom: 14,
    borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  backBtn: { width: 40, height: 40, justifyContent: 'center' },
  backText: { fontSize: 22, color: colors.textPrimary },
  headerTitle: { fontSize: 18, fontWeight: '800', color: colors.textPrimary },

  // Meal type pills
  mealTypeScroll: { marginVertical: 14 },
  mealPill: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingVertical: 8, paddingHorizontal: 14, borderRadius: 20,
    backgroundColor: colors.surface, marginRight: 8,
  },
  mealPillActive: { backgroundColor: colors.primary },
  mealPillIcon: { fontSize: 14 },
  mealPillText: { color: colors.textSecondary, fontWeight: '600', fontSize: 13 },

  // Search bar
  searchBar: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.surface, borderRadius: 12,
    paddingHorizontal: 14, paddingVertical: 10,
    marginHorizontal: 16, marginBottom: 12,
  },
  searchIcon: { fontSize: 16, marginRight: 8 },
  searchInput: { flex: 1, color: colors.textPrimary, fontSize: 15 },

  // No results
  noResultsCard: {
    marginHorizontal: 16, backgroundColor: colors.surface,
    borderRadius: 12, padding: 16, alignItems: 'center', marginBottom: 12,
  },
  noResultsText: { color: colors.textSecondary, fontSize: 14, marginBottom: 12 },
  customFoodBtn: {
    backgroundColor: colors.primary, borderRadius: 10,
    paddingVertical: 10, paddingHorizontal: 20,
  },
  customFoodBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },

  // Section header
  sectionHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 16, marginBottom: 8,
  },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: colors.textPrimary },
  customFoodLink: { color: colors.primary, fontWeight: '700', fontSize: 13 },

  // Search result row
  resultRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.surface, marginHorizontal: 16,
    marginBottom: 8, borderRadius: 12, padding: 12,
  },
  resultName: { fontSize: 14, fontWeight: '700', color: colors.textPrimary },
  cuisineTag: {
    backgroundColor: colors.primary + '33', borderRadius: 6,
    paddingHorizontal: 6, paddingVertical: 2,
  },
  cuisineTagText: { color: colors.primary, fontSize: 10, fontWeight: '700' },
  resultMeta: { color: colors.textMuted, fontSize: 12, marginTop: 3 },
  addBtn: {
    width: 34, height: 34, borderRadius: 17,
    backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center',
  },
  addBtnDone: { backgroundColor: colors.success },
  addBtnText: { color: '#fff', fontSize: 18, fontWeight: '700', lineHeight: 22 },

  // Selected section
  selectedSection: { marginTop: 20, paddingHorizontal: 16 },
  selectedRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.surface, borderRadius: 12,
    padding: 12, marginBottom: 8,
  },
  selectedName: { fontSize: 14, fontWeight: '700', color: colors.textPrimary },
  selectedMeta: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  stepperRow: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 10 },
  stepperBtn: {
    width: 30, height: 30, borderRadius: 15,
    backgroundColor: colors.surfaceHighlight, alignItems: 'center', justifyContent: 'center',
  },
  stepperBtnText: { color: colors.primary, fontSize: 18, fontWeight: '700', lineHeight: 22 },
  stepperValue: {
    minWidth: 32, textAlign: 'center',
    color: colors.textPrimary, fontSize: 15, fontWeight: '700',
  },
  removeBtn: { padding: 6 },
  removeBtnText: { color: colors.error, fontSize: 22, fontWeight: '700' },

  // Totals
  totalsCard: {
    backgroundColor: colors.surfaceHighlight, borderRadius: 10,
    padding: 12, marginTop: 4, marginBottom: 14,
  },
  totalsText: { color: colors.textPrimary, fontWeight: '700', fontSize: 13 },

  // Save button
  saveBtn: {
    backgroundColor: colors.primary, borderRadius: 14,
    paddingVertical: 15, alignItems: 'center',
  },
  saveBtnText: { color: '#fff', fontWeight: '800', fontSize: 16 },
})
