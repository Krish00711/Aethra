const UNSPLASH_KEY = process.env.EXPO_PUBLIC_UNSPLASH_KEY

// Cache to avoid repeated API calls
const imageCache: Record<string, string> = {}

export const imageService = {
  
  // Get workout image by focus/type
  getWorkoutImage: async (focus: string, mode: string): Promise<string> => {
    const cacheKey = focus + mode
    if (imageCache[cacheKey]) return imageCache[cacheKey]
    
    // Build search query
    const queryMap: Record<string, string> = {
      'Push': 'gym chest workout bodybuilder',
      'Pull': 'gym back workout pullup',
      'Legs': 'gym leg workout squat',
      'Full Body': 'gym workout training',
      'Upper Body': 'gym upper body workout',
      'Lower Body': 'gym leg workout',
      'Morning Flow': 'yoga morning stretch',
      'Strength & Balance': 'yoga strength pose',
      'Evening Wind-Down': 'yoga relaxation evening',
      'Latin Cardio': 'zumba dance fitness',
      'Bollywood Mix': 'dance fitness workout',
      'Cardio Blast': 'cardio workout fitness',
      'default': 'fitness workout gym'
    }
    
    const query = queryMap[focus] || queryMap['default']
    
    try {
      if (!UNSPLASH_KEY) throw new Error('No API key')
      const response = await fetch(
        `https://api.unsplash.com/search/photos` +
        `?query=${encodeURIComponent(query)}` +
        `&per_page=1&orientation=landscape` +
        `&client_id=${UNSPLASH_KEY}`
      )
      const data = await response.json()
      const url = data.results?.[0]?.urls?.regular || getFallbackImage(mode)
      
      imageCache[cacheKey] = url
      return url
    } catch {
      const fallbackUrl = getFallbackImage(mode)
      imageCache[cacheKey] = fallbackUrl
      return fallbackUrl
    }
  },
  
  // Get exercise image by name
  getExerciseImage: async (exerciseName: string): Promise<string> => {
    if (imageCache[exerciseName]) return imageCache[exerciseName]
    
    const query = exerciseName + ' exercise demonstration'
    
    try {
      if (!UNSPLASH_KEY) throw new Error('No API key')
      const response = await fetch(
        `https://api.unsplash.com/search/photos` +
        `?query=${encodeURIComponent(query)}` +
        `&per_page=1&orientation=squarish` +
        `&client_id=${UNSPLASH_KEY}`
      )
      const data = await response.json()
      const url = data.results?.[0]?.urls?.small || getFallbackExerciseImage(exerciseName)
      
      imageCache[exerciseName] = url
      return url
    } catch {
      const fallbackUrl = getFallbackExerciseImage(exerciseName)
      imageCache[exerciseName] = fallbackUrl
      return fallbackUrl
    }
  },
}

// Fallback images (use these if Unsplash fails or key missing)
// Free fitness images from Pexels (no API key needed for direct URLs)
const getFallbackImage = (mode: string): string => {
  const fallbacks: Record<string, string> = {
    gym: 'https://images.pexels.com/photos/841130/pexels-photo-841130.jpeg?w=800',
    home: 'https://images.pexels.com/photos/4498482/pexels-photo-4498482.jpeg?w=800',
    yoga: 'https://images.pexels.com/photos/3822622/pexels-photo-3822622.jpeg?w=800',
    zumba: 'https://images.pexels.com/photos/3768916/pexels-photo-3768916.jpeg?w=800',
  }
  return fallbacks[mode] || fallbacks['gym']
}

const getFallbackExerciseImage = (name: string): string => {
  // Generic exercise images by category
  const lower = name.toLowerCase()
  if (lower.includes('squat') || lower.includes('leg'))
    return 'https://images.pexels.com/photos/3289711/pexels-photo-3289711.jpeg?w=200'
  if (lower.includes('bench') || lower.includes('chest') || lower.includes('push'))
    return 'https://images.pexels.com/photos/3837781/pexels-photo-3837781.jpeg?w=200'
  if (lower.includes('pull') || lower.includes('row') || lower.includes('back'))
    return 'https://images.pexels.com/photos/4162449/pexels-photo-4162449.jpeg?w=200'
  if (lower.includes('yoga') || lower.includes('pose') || lower.includes('warrior'))
    return 'https://images.pexels.com/photos/3822864/pexels-photo-3822864.jpeg?w=200'
  if (lower.includes('zumba') || lower.includes('dance'))
    return 'https://images.pexels.com/photos/3768916/pexels-photo-3768916.jpeg?w=200'
  return 'https://images.pexels.com/photos/1552242/pexels-photo-1552242.jpeg?w=200'
}
