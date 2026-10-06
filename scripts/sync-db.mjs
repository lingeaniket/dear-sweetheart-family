import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Read .env.local
const envContent = fs.readFileSync(path.join(__dirname, '..', '.env.local'), 'utf-8');
const match = envContent.match(/MONGODB_URI="([^"]+)"/);
if (!match) {
  console.error('No MONGODB_URI found in .env.local');
  process.exit(1);
}
const uri = match[1];

// Read lib/initialData.ts to get INITIAL_FAMILIES
// Or import if possible. Let's do a quick regex / JSON parse or import directly.
// Since initialData.ts is TypeScript, let's read the data/families.json or parse.
async function sync() {
  console.log('Connecting to MongoDB...');
  await mongoose.connect(uri);
  console.log('Connected to database:', mongoose.connection.name);

  const db = mongoose.connection.db;

  // Clear both separate collections
  console.log('Dropping/clearing separate collections: families and family_members...');
  await db.collection('families').deleteMany({});
  await db.collection('family_members').deleteMany({});

  console.log('Cleared both collections successfully.');
  await mongoose.disconnect();
}

sync().catch(err => {
  console.error('Sync failed:', err);
  process.exit(1);
});
