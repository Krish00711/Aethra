import api from './api'

async function findMatches() {
  try {
    const res = await api.get('/social/matches')
    return res?.matches || []
  } catch (e) {
    console.warn('find matches failed', e)
    return []
  }
}

async function respondToMatch(id: string, decision: 'accepted' | 'declined') {
  try {
    await api.post(`/social/respond`, { id, decision })
    return true
  } catch (e) {
    console.warn('respond to match failed', e)
    return false
  }
}

export default { findMatches, respondToMatch }
