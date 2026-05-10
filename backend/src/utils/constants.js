module.exports = {
  // ─── FITNESS ──────────────────────────────────────
  FITNESS_GOALS: [
    'fat_loss', 'muscle_gain', 'recomposition',
    'endurance', 'flexibility', 'general_fitness'
  ],
  EXPERIENCE_LEVELS: ['beginner', 'intermediate', 'advanced'],
  WORKOUT_MODES: ['gym', 'home', 'both'],
  DIET_TYPES: ['veg', 'non_veg', 'jain', 'vegan'],
  REGIONS: [
    'north_indian', 'south_indian', 'east_indian',
    'west_indian', 'pan_indian'
  ],

  // ─── WORKOUT ──────────────────────────────────────
  WORKOUT_STATUS: {
    COMPLETED: 'completed',
    SKIPPED: 'skipped',
    PARTIAL: 'partial',
    REST_DAY: 'rest_day',
  },
  DAYS_OF_WEEK: [
    'monday','tuesday','wednesday',
    'thursday','friday','saturday','sunday'
  ],

  // ─── NOTIFICATIONS ────────────────────────────────
  NOTIFICATION_TYPES: {
    WORKOUT_REMINDER: 'workout_reminder',
    DIET_REMINDER: 'diet_reminder',
    WATER_REMINDER: 'water_reminder',
    STREAK_ALERT: 'streak_alert',
    WEEKLY_REVIEW: 'weekly_review',
    ACHIEVEMENT: 'achievement',
    SOCIAL: 'social',
    SYSTEM: 'system',
  },

  // ─── GAMIFICATION ─────────────────────────────────
  POINTS: {
    WORKOUT_COMPLETE: 50,
    DIET_LOG: 20,
    HABIT_LOG: 10,
    STREAK_7_DAYS: 100,
    STREAK_30_DAYS: 500,
    WEEKLY_REVIEW: 50,
    FIRST_PR: 200,
  },
  BADGES: {
    FIRST_WORKOUT: 'first_workout',
    WEEK_STREAK: 'week_streak',
    MONTH_STREAK: 'month_streak',
    FIRST_PR: 'first_pr',
    DIET_WEEK: 'diet_week',
    EARLY_BIRD: 'early_bird',
  },

  // ─── PAGINATION ───────────────────────────────────
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_LIMIT: 50,

  // ─── TOKENS ───────────────────────────────────────
  ACCESS_TOKEN_COOKIE: 'aethra_access',
  REFRESH_TOKEN_COOKIE: 'aethra_refresh',

  // ─── CACHE TTL (seconds) ──────────────────────────
  CACHE_TTL: {
    USER_PROFILE: 300,
    WORKOUT_PLAN: 3600,
    DIET_PLAN: 3600,
    LEADERBOARD: 60,
  },
}
