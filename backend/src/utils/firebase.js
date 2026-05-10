/**
 * Firebase Admin SDK wrapper.
 * Initialises lazily — only when FIREBASE_PROJECT_ID is set.
 * Safe to import even when Firebase is not configured.
 */
let messaging = null;
let initialised = false;

const initFirebase = () => {
	if (initialised) return;
	initialised = true;

	const { FIREBASE_PROJECT_ID, FIREBASE_PRIVATE_KEY, FIREBASE_CLIENT_EMAIL } = process.env;

	if (!FIREBASE_PROJECT_ID || !FIREBASE_PRIVATE_KEY || !FIREBASE_CLIENT_EMAIL) {
		console.log('[Firebase] Credentials not set — push notifications disabled');
		return;
	}

	try {
		const admin = require('firebase-admin');

		if (!admin.apps.length) {
			admin.initializeApp({
				credential: admin.credential.cert({
					projectId: FIREBASE_PROJECT_ID,
					// .env stores the key with literal \n — replace with real newlines
					privateKey: FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
					clientEmail: FIREBASE_CLIENT_EMAIL,
				}),
			});
		}

		messaging = admin.messaging();
		console.log('[Firebase] Initialised — push notifications enabled');
	} catch (err) {
		console.error('[Firebase] Init failed:', err.message);
		messaging = null;
	}
};

/**
 * Send a push notification to a single FCM device token.
 * Silently skips if Firebase is not configured or token is missing.
 *
 * @param {string} fcmToken   - Device FCM token
 * @param {string} title      - Notification title
 * @param {string} body       - Notification body
 * @param {object} data       - Optional key-value data payload
 * @returns {Promise<boolean>} - true if sent, false if skipped/failed
 */
const sendPushNotification = async (fcmToken, title, body, data = {}) => {
	initFirebase();

	if (!messaging) return false;
	if (!fcmToken) return false;

	try {
		await messaging.send({
			token: fcmToken,
			notification: { title, body },
			data: Object.fromEntries(
				Object.entries(data).map(([k, v]) => [k, String(v)])
			),
			android: {
				priority: 'high',
				notification: { sound: 'default' },
			},
			apns: {
				payload: { aps: { sound: 'default' } },
			},
		});
		return true;
	} catch (err) {
		// Token expired / unregistered — not a fatal error
		if (err.code === 'messaging/registration-token-not-registered' ||
			err.code === 'messaging/invalid-registration-token') {
			console.warn('[Firebase] Stale FCM token for notification, skipping');
		} else {
			console.error('[Firebase] Send error:', err.message);
		}
		return false;
	}
};

module.exports = { sendPushNotification };
