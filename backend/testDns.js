// Test how Node.js resolves DNS — different from PowerShell
const dns = require('dns');
const dnsPromises = require('dns').promises;

async function testDns() {
  console.log('--- Node.js DNS Resolution Test ---\n');

  // Test 1: SRV lookup via Node
  console.log('1. Testing SRV lookup via Node dns module...');
  try {
    const srv = await dnsPromises.resolveSrv('_mongodb._tcp.aethra.klhtzwn.mongodb.net');
    console.log('✅ SRV resolved:', JSON.stringify(srv, null, 2));
  } catch (err) {
    console.error('❌ SRV lookup failed:', err.code, err.message);
  }

  // Test 2: Regular A record
  console.log('\n2. Testing A record for shard host...');
  try {
    const a = await dnsPromises.resolve4('ac-rb3vckc-shard-00-00.klhtzwn.mongodb.net');
    console.log('✅ A record resolved:', a);
  } catch (err) {
    console.error('❌ A record failed:', err.code, err.message);
  }

  // Test 3: What DNS servers is Node using?
  console.log('\n3. DNS servers Node.js is using:');
  console.log(dns.getServers());
}

testDns();
