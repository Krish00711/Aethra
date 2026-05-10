import api from './api'

export const chatService = {
	startSession: async () => {
		try {
			const res: any = await api.post('/chat/session')
			// Backend returns { success, message, data: { session: { _id, ... } } }
			const session = res?.data?.session || res?.session || res?.data || res
			return session?._id || session?.id || null
		} catch (e) {
			console.warn('chat session start failed', e)
			return null
		}
	},

	sendMessage: async (sessionId: string | null, message: string) => {
		try {
			if (sessionId) {
				const res: any = await api.post(`/chat/session/${sessionId}/message`, { message })
				// Backend returns { success, message, data: { response, session } }
				const data = res?.data || res
				const text = data?.response || data?.message || data?.text || 'No response'
				return { text }
			}
			// No session — create one first then send
			const sessionRes: any = await api.post('/chat/session')
			const newSession = sessionRes?.data?.session || sessionRes?.session || sessionRes?.data
			const newId = newSession?._id || newSession?.id
			if (newId) {
				const res: any = await api.post(`/chat/session/${newId}/message`, { message })
				const data = res?.data || res
				return { text: data?.response || 'No response', sessionId: newId }
			}
			return { text: 'Could not start chat session' }
		} catch (e: any) {
			throw new Error(e?.message || 'Failed to send message')
		}
	},

	getSessions: () => api.get('/chat/sessions'),
	getSession: (sessionId: string) => api.get(`/chat/session/${sessionId}`),
}

export default chatService
