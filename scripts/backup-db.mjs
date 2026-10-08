import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const envPath = path.join(__dirname, '..', '.env.local');
const envContent = fs.readFileSync(envPath, 'utf-8');
const match = envContent.match(/MONGODB_URI="([^"]+)"/);

if (!match) {
  console.error('No MONGODB_URI found in .env.local');
  process.exit(1);
}

const uri = match[1];

async function backup() {
  console.log('Connecting to MongoDB...');
  await mongoose.connect(uri);
  const db = mongoose.connection.db;
  console.log('Connected to database:', mongoose.connection.name);

  const collections = await db.listCollections().toArray();
  const backupData = {
    timestamp: new Date().toISOString(),
    database: mongoose.connection.name,
    collections: {},
  };

  const backupDir = path.join(__dirname, '..', 'data', 'backups');
  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true });
  }

  for (const collInfo of collections) {
    const collName = collInfo.name;
    const docs = await db.collection(collName).find({}).toArray();
    backupData.collections[collName] = docs;
    console.log(`Exported ${docs.length} documents from collection '${collName}'`);
  }

  const timestampStr = new Date().toISOString().replace(/[:.]/g, '-');
  const backupFilePath = path.join(backupDir, `db-backup-${timestampStr}.json`);
  fs.writeFileSync(backupFilePath, JSON.stringify(backupData, null, 2), 'utf-8');

  // Also update data/last-available-db-backup.json and data/families.json if families exist
  const lastBackupPath = path.join(__dirname, '..', 'data', 'last-available-db-backup.json');
  fs.writeFileSync(lastBackupPath, JSON.stringify(backupData, null, 2), 'utf-8');

  // If families & family_members are present, assemble families.json format too
  if (backupData.collections['families'] && backupData.collections['family_members']) {
    const families = backupData.collections['families'];
    const members = backupData.collections['family_members'];
    const memberMap = new Map();
    for (const m of members) {
      const list = memberMap.get(m.familyId) || [];
      list.push(m);
      memberMap.set(m.familyId, list);
    }
    const combined = families.map(f => ({
      ...f,
      members: memberMap.get(f.id) || []
    }));
    const familiesPath = path.join(__dirname, '..', 'data', 'families.json');
    fs.writeFileSync(familiesPath, JSON.stringify(combined, null, 2), 'utf-8');
    console.log(`Also synced data/families.json with ${combined.length} families.`);
  }

  console.log(`Backup completed successfully! Saved to: ${backupFilePath}`);
  await mongoose.disconnect();
}

backup().catch(err => {
  console.error('Backup failed:', err);
  process.exit(1);
});
