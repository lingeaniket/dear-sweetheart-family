import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const initialDataPath = path.join(__dirname, '..', 'lib', 'initialData.ts');
let content = fs.readFileSync(initialDataPath, 'utf-8');

// Find all IDs
const idMap = new Map();

// Helper to generate UUID based on string hash for deterministic mapping
function deterministicUUID(name) {
  const hash = crypto.createHash('md5').update('dear-sweetheart-' + name).digest('hex');
  // Format as UUID v4: 8-4-4-4-12
  return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-4${hash.slice(13, 16)}-a${hash.slice(17, 20)}-${hash.slice(20, 32)}`;
}

// Find all family and member IDs in content
const idMatches = content.match(/id:\s*['"]([^'"]+)['"]/g) || [];
for (const m of idMatches) {
  const id = m.replace(/id:\s*['"]/, '').replace(/['"]/, '');
  if (!idMap.has(id)) {
    idMap.set(id, deterministicUUID(id));
  }
}

console.log(`Found ${idMap.size} unique IDs to convert to UUID.`);

for (const [oldId, newUuid] of idMap.entries()) {
  // Replace in content: exact word boundary or quotes
  const regex = new RegExp(`(['"])${oldId}(['"])`, 'g');
  content = content.replace(regex, `$1${newUuid}$2`);
}

fs.writeFileSync(initialDataPath, content, 'utf-8');
console.log('Updated lib/initialData.ts with valid v4 UUIDs!');
