const { MongoClient, ServerApiVersion } = require('mongodb');
const dns = require('dns');

// Fix: Node's DNS is pointing to 127.0.0.1 (dead local proxy) — override to Google DNS
dns.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1']);

const uri = "mongodb+srv://krishnasharmabcgp9_db_user:75khuqAkXZBYFEIu@aethra.klhtzwn.mongodb.net/aethra?retryWrites=true&w=majority&appName=Aethra";

const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
  serverSelectionTimeoutMS: 10000,
});

async function run() {
  try {
    console.log('Attempting connection...');
    await client.connect();
    await client.db("admin").command({ ping: 1 });
    console.log("✅ MongoDB Connected Successfully!");
  } catch (err) {
    console.error("❌ Connection failed:", err.message);
  } finally {
    await client.close();
  }
}

run();
