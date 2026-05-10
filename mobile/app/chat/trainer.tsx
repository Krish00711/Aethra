import React, { useEffect, useRef, useState } from 'react'
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  TextInput, KeyboardAvoidingView, Platform, Animated
} from 'react-native'
import { StatusBar } from 'expo-status-bar'
import { SafeAreaView } from 'react-native-safe-area-context'
import * as Haptics from 'expo-haptics'
import { useRouter } from 'expo-router'
import { LinearGradient } from 'expo-linear-gradient'
import { Ionicons } from '@expo/vector-icons'
import chatService from '../../src/services/chatService'

type Msg = { id: string; text: string; sender: 'user' | 'ai'; time: string }

const SUGGESTIONS = [
  { icon: '💪', text: 'Create my workout plan' },
  { icon: '🥗', text: 'What should I eat today?' },
  { icon: '😔', text: 'I missed my workout' },
  { icon: '📈', text: 'How do I build muscle?' }
]

function TypingDots() {
  const dot1 = useRef(new Animated.Value(0.3)).current
  const dot2 = useRef(new Animated.Value(0.3)).current
  const dot3 = useRef(new Animated.Value(0.3)).current

  useEffect(() => {
    const animate = (val: Animated.Value, delay: number) => {
      Animated.loop(
        Animated.sequence([
          Animated.timing(val, { toValue: 1, duration: 400, delay, useNativeDriver: true }),
          Animated.timing(val, { toValue: 0.3, duration: 400, useNativeDriver: true }),
        ])
      ).start()
    }
    animate(dot1, 0)
    animate(dot2, 150)
    animate(dot3, 300)
  }, [])

  return (
    <View style={typingStyles.container}>
      <Animated.View style={[typingStyles.dot, { opacity: dot1 }]} />
      <Animated.View style={[typingStyles.dot, { opacity: dot2 }]} />
      <Animated.View style={[typingStyles.dot, { opacity: dot3 }]} />
    </View>
  )
}
const typingStyles = StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'center', padding: 4, gap: 4, minHeight: 20 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#8E8E93' }
})

export default function TrainerChat() {
  const router = useRouter()
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [messages, setMessages] = useState<Msg[]>([])
  const [text, setText] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const [inputFocused, setInputFocused] = useState(false)
  const flatRef = useRef<FlatList<any>>(null)

  useEffect(() => {
    let mounted = true
    ;(async () => {
      try {
        const sid = await chatService.startSession()
        if (!mounted) return
        setSessionId(sid)
      } catch (e) {
        console.warn('chat start failed', e)
      }
    })()
    return () => { mounted = false }
  }, [])

  const now = () => new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })

  const send = async (msgText?: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
    const body = (msgText ?? text).trim()
    if (!body || isTyping) return
    
    const userMsg: Msg = { id: String(Date.now()), text: body, sender: 'user', time: now() }
    setMessages((m) => [...m, userMsg])
    if (!msgText) setText('')
    flatRef.current?.scrollToOffset({ offset: 0 })

    setIsTyping(true)
    try {
      const res = await chatService.sendMessage(sessionId, body)
      const aiMsg: Msg = { id: String(Date.now() + 1), text: res?.text || 'Sorry, something went wrong.', sender: 'ai', time: now() }
      setMessages((m) => [...m, aiMsg])
    } catch (e) {
      setMessages((m) => [...m, { id: String(Date.now() + 2), text: 'Error: failed to get response', sender: 'ai', time: now() }])
    } finally {
      setIsTyping(false)
      setTimeout(() => flatRef.current?.scrollToOffset({ offset: 0 }), 50)
    }
  }

  const renderItem = ({ item, index }: { item: Msg, index: number }) => {
    const isUser = item.sender === 'user'
    
    // Show AI avatar only for the last AI message in a group (since inverted, it's the top visually)
    // Actually, in an inverted list, index 0 is bottom. The prompt said "Avatar above first message".
    const showAvatar = !isUser && (index === messages.length - 1 || messages[index + 1]?.sender === 'user')

    return (
      <View style={[styles.msgRow, isUser ? { justifyContent: 'flex-end' } : { justifyContent: 'flex-start' }]}>
        {!isUser && (
          <View style={styles.aiAvatarPlaceholder}>
            {showAvatar && (
              <LinearGradient colors={['#FF6B00', '#FF8C33']} style={styles.aiSmallAvatar}>
                <Text style={{ fontSize: 14 }}>🤖</Text>
              </LinearGradient>
            )}
          </View>
        )}

        {isUser ? (
          <LinearGradient colors={['#FF6B00', '#FF8C33']} style={[styles.bubble, styles.userBubble]}>
            <Text style={styles.userText}>{item.text}</Text>
            <Text style={styles.timestampLight}>{item.time}</Text>
          </LinearGradient>
        ) : (
          <View style={[styles.bubble, styles.aiBubble]}>
            <Text style={styles.aiText}>{item.text}</Text>
            <Text style={styles.timestampDark}>{item.time}</Text>
          </View>
        )}
      </View>
    )
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar style="light" backgroundColor="#000000" />
      <KeyboardAvoidingView style={styles.keyboardView} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      
      {/* ── HEADER ── */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); router.back(); }} style={styles.headerBtn}>
          <Ionicons name="chevron-back" size={24} color="#FF6B00" />
        </TouchableOpacity>
        
        <View style={styles.headerCenter}>
          <LinearGradient colors={['#FF6B00', '#FF8C33']} style={styles.headerAvatar}>
            <Text style={{ fontSize: 20 }}>🤖</Text>
          </LinearGradient>
          <View style={{ marginLeft: 12 }}>
            <Text style={styles.headerTitle}>Aethra AI</Text>
            <View style={styles.statusRow}>
              <View style={styles.statusDot} />
              <Text style={styles.statusText}>Online</Text>
            </View>
          </View>
        </View>

        <TouchableOpacity style={styles.headerBtn} onPress={() => Haptics.selectionAsync()}>
          <Ionicons name="ellipsis-horizontal" size={24} color="#8E8E93" />
        </TouchableOpacity>
      </View>

      {/* ── MESSAGES OR EMPTY STATE ── */}
      {messages.length === 0 ? (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyGlowWrap}>
            <LinearGradient colors={['#FF6B00', '#FF8C33']} style={styles.emptyAvatar}>
              <Text style={{ fontSize: 48 }}>🤖</Text>
            </LinearGradient>
          </View>
          <Text style={styles.emptyTitle}>Ask Aethra Anything</Text>
          <Text style={styles.emptySubtitle}>Your AI fitness coach, powered by Groq</Text>

          <View style={styles.suggestionsGrid}>
            {SUGGESTIONS.map((s, i) => (
              <TouchableOpacity key={i} style={styles.suggestionChip} onPress={() => send(s.text)} activeOpacity={0.7}>
                <Text style={{ fontSize: 20, marginBottom: 8 }}>{s.icon}</Text>
                <Text style={styles.suggestionText}>{s.text}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      ) : (
        <FlatList
          ref={flatRef}
          data={[...messages].reverse()}
          renderItem={renderItem}
          keyExtractor={(i) => i.id}
          inverted
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={isTyping ? (
            <View style={[styles.msgRow, { justifyContent: 'flex-start' }]}>
              <View style={styles.aiAvatarPlaceholder} />
              <View style={[styles.bubble, styles.aiBubble]}>
                <TypingDots />
              </View>
            </View>
          ) : null}
        />
      )}

      {/* ── INPUT BAR ── */}
      <View style={styles.inputContainer}>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="Message Aethra..."
          placeholderTextColor="#48484A"
          multiline
          onFocus={() => setInputFocused(true)}
          onBlur={() => setInputFocused(false)}
          style={[styles.input, inputFocused && { borderWidth: 1, borderColor: '#FF6B00' }]}
        />
        
        {text.trim().length === 0 ? (
          <TouchableOpacity style={styles.micBtn} activeOpacity={0.7}>
            <Ionicons name="mic-outline" size={28} color="#48484A" />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity onPress={() => send()} disabled={isTyping} activeOpacity={0.8}>
            <LinearGradient colors={['#FF6B00', '#FF8C33']} style={styles.sendCircle}>
              <Ionicons name="send" size={18} color="#FFF" style={{ marginLeft: 2 }} />
            </LinearGradient>
          </TouchableOpacity>
        )}
      </View>

      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000000' },
  keyboardView: { flex: 1 },

  // Header
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingTop: 16, paddingBottom: 16,
    paddingHorizontal: 20,
    backgroundColor: '#000000',
    borderBottomWidth: 0.5, borderBottomColor: '#1C1C1E'
  },
  headerBtn: { padding: 4 },
  headerCenter: { flexDirection: 'row', alignItems: 'center', flex: 1, marginLeft: 16 },
  headerAvatar: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontFamily: 'Poppins_600SemiBold', fontSize: 15, color: '#FFF' },
  statusRow: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
  statusDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#34C759', marginRight: 6 },
  statusText: { fontFamily: 'Poppins_400Regular', fontSize: 12, color: '#8E8E93' },

  // Empty State
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 20 },
  emptyGlowWrap: { 
    shadowColor: '#FF6B00', shadowOffset: { width: 0, height: 0 }, 
    shadowOpacity: 0.5, shadowRadius: 30, elevation: 10, marginBottom: 24 
  },
  emptyAvatar: { width: 100, height: 100, borderRadius: 50, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { fontFamily: 'Poppins_700Bold', fontSize: 22, color: '#FFF', marginBottom: 6 },
  emptySubtitle: { fontFamily: 'Poppins_400Regular', fontSize: 13, color: '#8E8E93', marginBottom: 40, textAlign: 'center' },
  suggestionsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12 },
  suggestionChip: { 
    width: '46%', backgroundColor: '#1C1C1E', borderWidth: 1, borderColor: '#38383A', 
    borderRadius: 14, padding: 14 
  },
  suggestionText: { fontFamily: 'Poppins_500Medium', fontSize: 13, color: '#8E8E93' },

  // List
  listContent: { paddingHorizontal: 16, paddingVertical: 16, gap: 12 },
  msgRow: { flexDirection: 'row', alignItems: 'flex-end', marginBottom: 8 },
  aiAvatarPlaceholder: { width: 28, marginRight: 8, alignItems: 'center', justifyContent: 'flex-end' },
  aiSmallAvatar: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginBottom: 2 },
  
  bubble: { padding: 14, maxWidth: '80%', borderRadius: 20 },
  userBubble: { borderTopRightRadius: 4 },
  aiBubble: { backgroundColor: '#1C1C1E', borderTopLeftRadius: 4 },

  userText: { fontFamily: 'Poppins_500Medium', fontSize: 15, color: '#FFF' },
  aiText:   { fontFamily: 'Poppins_400Regular', fontSize: 15, color: '#FFF' },
  
  timestampLight: { fontFamily: 'Poppins_400Regular', fontSize: 10, color: '#FFFFFFCC', marginTop: 4, alignSelf: 'flex-end' },
  timestampDark:  { fontFamily: 'Poppins_400Regular', fontSize: 10, color: '#48484A', marginTop: 4, alignSelf: 'flex-end' },

  // Input
  inputContainer: {
    flexDirection: 'row', alignItems: 'flex-end',
    backgroundColor: '#000000', borderTopWidth: 0.5, borderTopColor: '#1C1C1E',
    paddingHorizontal: 16, paddingVertical: 12, paddingBottom: Platform.OS === 'ios' ? 32 : 12,
    gap: 10
  },
  input: {
    flex: 1, backgroundColor: '#1C1C1E', borderRadius: 24,
    paddingHorizontal: 18, paddingTop: 14, paddingBottom: 14,
    color: '#FFF', fontFamily: 'Poppins_400Regular', fontSize: 15,
    maxHeight: 100, borderWidth: 1, borderColor: 'transparent'
  },
  sendCircle: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', marginBottom: 2 },
  micBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginBottom: 2 }
})
