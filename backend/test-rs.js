const { MongoClient } = require('mongodb');

async function findReplicaSet() {
  const uri = 'mongodb://sweeti:sweeti250310@cluster0-shard-00-00.znjr1.mongodb.net:27017/?ssl=true&authSource=admin';
  const client = new MongoClient(uri, { directConnection: true, serverSelectionTimeoutMS: 10000 });
  try {
    await client.connect();
    const admin = client.db('admin');
    const result = await admin.command({ hello: 1 });
    console.log('ReplicaSet name:', result.setName);
    await client.close();
  } catch (err) {
    console.log('Error:', err.message);
  }
}

findReplicaSet();
