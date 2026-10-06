import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MONGODB_URI = "mongodb://lingeaniket10_db_user:laWQEgLcFadJkQLe@ac-zrg046h-shard-00-00.nenoktu.mongodb.net:27017,ac-zrg046h-shard-00-01.nenoktu.mongodb.net:27017,ac-zrg046h-shard-00-02.nenoktu.mongodb.net:27017/dear-sweetheart-family?ssl=true&replicaSet=atlas-mabf6y-shard-0&authSource=admin";

// Read fallback families data
const dataFilePath = path.join(__dirname, '..', 'data', 'families.json');
let families = [];

if (fs.existsSync(dataFilePath)) {
  families = JSON.parse(fs.readFileSync(dataFilePath, 'utf8'));
}

async function run() {
  await mongoose.connect(MONGODB_URI);
  console.log('Connected to MongoDB Atlas');

  const db = mongoose.connection.db;
  
  // Drop current records to re-populate cleanly
  await db.collection('families').deleteMany({});
  await db.collection('family_members').deleteMany({});

  const familyDocs = [];
  const memberDocs = [];

  for (const f of families) {
    familyDocs.push({
      id: f.id,
      name: f.name,
      motto: f.motto || '',
      description: f.description || '',
      origin: f.origin || '',
      establishedYear: f.establishedYear,
      badgeColor: f.badgeColor,
    });

    if (f.members && f.members.length > 0) {
      for (const m of f.members) {
        memberDocs.push({
          ...m,
          familyId: f.id,
          isAdopted: Boolean(m.isAdopted),
        });
      }
    }
  }

  if (familyDocs.length > 0) {
    await db.collection('families').insertMany(familyDocs);
  }
  if (memberDocs.length > 0) {
    await db.collection('family_members').insertMany(memberDocs);
  }

  console.log(`Re-seeded ${familyDocs.length} families and ${memberDocs.length} members successfully.`);
  await mongoose.disconnect();
}

run().catch(console.error);
