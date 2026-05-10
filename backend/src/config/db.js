const mongoose = require('mongoose');
const dns = require('dns');
const { MONGODB_URI } = require('./env');

// Force Node.js to use Google DNS instead of the broken local resolver (127.0.0.1)
// This fixes ECONNREFUSED on SRV lookups caused by a dead local DNS proxy
dns.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1']);

const connectDB = async () => {
	try {
		await mongoose.connect(MONGODB_URI, {
			serverSelectionTimeoutMS: 10000,
			socketTimeoutMS: 45000,
		});
		console.log(`MongoDB connected: ${mongoose.connection.host}`);
	} catch (error) {
		console.error('MongoDB connection failed:', error.message);
		process.exit(1);
	}
};

module.exports = {
	connectDB,
};
