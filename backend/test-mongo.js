const dns = require('dns');
const { MongoClient } = require('mongodb');

// Test 1: Node.js DNS SRV resolution
console.log('Test 1: Node.js DNS SRV resolution...');
dns.resolveSrv('_mongodb._tcp.cluster0.znjr1.mongodb.net', (err, addresses) => {
  if (err) {
    console.log('SRV lookup FAILED:', err.message);
  } else {
    console.log('SRV lookup SUCCESS:', addresses);
  }
});

// Test 2: Direct connection (bypasses SRV)
async function testDirect() {
  console.log('\nTest 2: Direct connection...');
  const uri = 'mongodb://sweeti:sweeti250310@cluster0-shard-00-00.znjr1.mongodb.net:27017,cluster0-shard-00-01.znjr1.mongodb.net:27017,cluster0-shard-00-02.znjr1.mongodb.net:27017/team-task-manager?ssl=true&authSource=admin&retryWrites=true&w=majority';
  const client = new MongoClient(uri);
  try {
    await client.connect();
    console.log('Direct connection SUCCESS');
    await client.close();
  } catch (err) {
    console.log('Direct connection FAILED:', err.message);
    if (err.message.includes('replicaSet')) {
      console.log('Need correct replicaSet name. Trying to detect...');
    }
  }
}

// Test 3: Try with common replicaSet names
async function testWithReplicaSet() {
  const replicaSets = ['atlas-13trtt-shard-0', 'atlas-znjr1-shard-0', 'rs0'];
  for (const rs of replicaSets) {
    console.log(`\nTest 3: Trying replicaSet=${rs}...`);
    const uri = `mongodb://sweeti:sweeti250310@cluster0-shard-00-00.znjr1.mongodb.net:27017,cluster0-shard-00-01.znjr1.mongodb.net:27017,cluster0-shard-00-02.znjr1.mongodb.net:27017/team-task-manager?ssl=true&replicaSet=${rs}&authSource=admin&retryWrites=true&w=majority`;
    const client = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 });
    try {
      await client.connect();
      console.log(`SUCCESS with replicaSet=${rs}`);
      await client.close();
      return rs;
    } catch (err) {
      console.log(`FAILED with replicaSet=${rs}:`, err.message.substring(0, 100));
    }
  }
  return null;
}

setTimeout(async () => {
  await testDirect();
  const workingRs = await testWithReplicaSet();
  if (workingRs) {
    console.log(`\n>>> Use this connection string in .env:`);
    console.log(`mongodb://sweeti:sweeti250310@cluster0-shard-00-00.znjr1.mongodb.net:27017,cluster0-shard-00-01.znjr1.mongodb.net:27017,cluster0-shard-00-02.znjr1.mongodb.net:27017/team-task-manager?ssl=true&replicaSet=${workingRs}&authSource=admin&retryWrites=true&w=majority`);
  }
  process.exit(0);
}, 2000);
