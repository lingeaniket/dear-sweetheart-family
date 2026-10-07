import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import connectToDatabase from './mongodb';
import { FamilyModel } from './models/Family';
import { FamilyMemberModel } from './models/FamilyMember';
import { Family, FamilyMember } from './types';
import { INITIAL_FAMILIES } from './initialData';

const DATA_DIR = path.join(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'families.json');

// In-memory fallback cache
let fallbackFamilies: Family[] = JSON.parse(JSON.stringify(INITIAL_FAMILIES));

function ensureFallbackFile(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(DATA_FILE)) {
      fs.writeFileSync(DATA_FILE, JSON.stringify(INITIAL_FAMILIES, null, 2), 'utf-8');
    }
  } catch (err) {
    console.error('Failed to initialize fallback file:', err);
  }
}

// Auto-seed separate MongoDB tables if empty
let isSeeded = false;
async function ensureDbSeeded() {
  if (isSeeded) return;
  try {
    const conn = await connectToDatabase();
    if (!conn) return;

    const familyCount = await FamilyModel.countDocuments();
    if (familyCount === 0) {
      console.log('Seeding separate families and family_members collections in MongoDB...');

      // 1. Seed families table (metadata only)
      const familyDocs = INITIAL_FAMILIES.map(f => ({
        id: f.id,
        name: f.name,
        motto: f.motto || '',
        description: f.description || '',
        origin: f.origin || '',
        establishedYear: f.establishedYear,
        badgeColor: f.badgeColor,
      }));
      await FamilyModel.insertMany(familyDocs);

      // 2. Seed family_members table (individual member records with foreign key familyId)
      const allMemberDocs: any[] = [];
      INITIAL_FAMILIES.forEach(f => {
        (f.members || []).forEach(m => {
          allMemberDocs.push({
            ...m,
            familyId: f.id,
            isAdopted: Boolean(m.isAdopted),
          });
        });
      });
      await FamilyMemberModel.insertMany(allMemberDocs);

      console.log(
        `Seeded ${familyDocs.length} families in 'families' table and ${allMemberDocs.length} members in 'family_members' table successfully!`
      );
    }
    isSeeded = true;
  } catch (err) {
    console.warn('Could not seed MongoDB, falling back to local storage:', err);
  }
}

/**
 * Get all families, joining members from the separate 'family_members' table
 */
export async function getFamilies(): Promise<Family[]> {
  try {
    const conn = await connectToDatabase();
    if (conn) {
      await ensureDbSeeded();

      // Fetch families metadata
      const famDocs = await FamilyModel.find({}).lean();

      // Fetch all family members
      const memberDocs = await FamilyMemberModel.find({}).lean();

      // Group members by familyId (foreign key join)
      const membersByFamily = new Map<string, FamilyMember[]>();
      for (const m of memberDocs) {
        const list = membersByFamily.get(m.familyId) || [];
        list.push({
          id: m.id,
          familyId: m.familyId,
          firstName: m.firstName,
          lastName: m.lastName,
          marathiName: m.marathiName,
          maidenName: m.maidenName,
          maidenSurname: m.maidenSurname || m.maidenName,
          maidenFatherName: m.maidenFatherName,
          nickname: m.nickname,
          gender: m.gender,
          generation: m.generation,
          isAdopted: Boolean(m.isAdopted),
          birthDate: m.birthDate,
          birthPlace: m.birthPlace,
          marriageDate: m.marriageDate,
          marriagePlace: m.marriagePlace,
          deathDate: m.deathDate,
          deathPlace: m.deathPlace,
          isLiving: m.isLiving,
          spouseId: m.spouseId,
          spouseIds: m.spouseIds || (m.spouseId ? [m.spouseId] : []),
          fatherId: m.fatherId,
          motherId: m.motherId,
          originalFatherId: m.originalFatherId,
          originalMotherId: m.originalMotherId,
          originalFatherName: m.originalFatherName,
          originalMotherName: m.originalMotherName,
          adoptionDate: m.adoptionDate,
          adoptionPlace: m.adoptionPlace,
          occupation: m.occupation,
          education: m.education,
          phone: m.phone,
          email: m.email,
          address: m.address,
          bio: m.bio,
          avatarUrl: m.avatarUrl,
          photoUrl: m.photoUrl,
          tags: m.tags,
        });
        membersByFamily.set(m.familyId, list);
      }

      // Join families with their respective members
      return famDocs.map(d => ({
        id: d.id,
        name: d.name,
        motto: d.motto,
        description: d.description,
        origin: d.origin,
        establishedYear: d.establishedYear,
        badgeColor: d.badgeColor,
        members: membersByFamily.get(d.id) || [],
      })) as Family[];
    }
  } catch (err) {
    console.error('MongoDB getFamilies error, using fallback:', err);
  }

  // Fallback
  ensureFallbackFile();
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf-8');
      fallbackFamilies = JSON.parse(raw);
    }
  } catch (e) {
    fallbackFamilies = INITIAL_FAMILIES;
  }
  return fallbackFamilies;
}

/**
 * Get a specific family by ID, joining members from 'family_members' table
 */
export async function getFamilyById(id: string): Promise<Family | undefined> {
  try {
    const conn = await connectToDatabase();
    if (conn) {
      await ensureDbSeeded();
      const doc = await FamilyModel.findOne({ id }).lean();
      if (doc) {
        // Query members from separate 'family_members' collection
        const members = await FamilyMemberModel.find({ familyId: id }).lean();
        return {
          id: doc.id,
          name: doc.name,
          motto: doc.motto,
          description: doc.description,
          origin: doc.origin,
          establishedYear: doc.establishedYear,
          badgeColor: doc.badgeColor,
          members: members.map(m => ({
            id: m.id,
            familyId: m.familyId,
            firstName: m.firstName,
            lastName: m.lastName,
            marathiName: m.marathiName,
            maidenName: m.maidenName,
            maidenSurname: m.maidenSurname || m.maidenName,
            maidenFatherName: m.maidenFatherName,
            nickname: m.nickname,
            gender: m.gender,
            generation: m.generation,
            isAdopted: Boolean(m.isAdopted),
            originalFatherId: m.originalFatherId,
            originalMotherId: m.originalMotherId,
            originalFatherName: m.originalFatherName,
            originalMotherName: m.originalMotherName,
            adoptionDate: m.adoptionDate,
            adoptionPlace: m.adoptionPlace,
            birthDate: m.birthDate,
            birthPlace: m.birthPlace,
            marriageDate: m.marriageDate,
            marriagePlace: m.marriagePlace,
            deathDate: m.deathDate,
            deathPlace: m.deathPlace,
            isLiving: m.isLiving,
            spouseId: m.spouseId,
            spouseIds: m.spouseIds || (m.spouseId ? [m.spouseId] : []),
            fatherId: m.fatherId,
            motherId: m.motherId,
            occupation: m.occupation,
            education: m.education,
            phone: m.phone,
            email: m.email,
            address: m.address,
            bio: m.bio,
            avatarUrl: m.avatarUrl,
            photoUrl: m.photoUrl,
            tags: m.tags,
          })),
        } as Family;
      }
    }
  } catch (err) {
    console.error('MongoDB getFamilyById error:', err);
  }

  const all = await getFamilies();
  return all.find(f => f.id === id);
}

/**
 * Add or update family metadata, storing in 'families' table,
 * and saving members in 'family_members' table
 */
export async function addOrUpdateFamily(family: Family): Promise<Family> {
  if (!family.id) {
    family.id = crypto.randomUUID();
  }

  try {
    const conn = await connectToDatabase();
    if (conn) {
      // 1. Save family metadata to 'families' collection
      await FamilyModel.findOneAndUpdate(
        { id: family.id },
        {
          id: family.id,
          name: family.name,
          motto: family.motto,
          description: family.description,
          origin: family.origin,
          establishedYear: family.establishedYear,
          badgeColor: family.badgeColor,
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );

      // 2. Save members to 'family_members' collection
      if (family.members && family.members.length > 0) {
        for (const m of family.members) {
          if (!m.id) m.id = crypto.randomUUID();
          m.familyId = family.id;
          await FamilyMemberModel.findOneAndUpdate(
            { id: m.id },
            { ...m, familyId: family.id, isAdopted: Boolean(m.isAdopted) },
            { upsert: true, new: true, setDefaultsOnInsert: true }
          );
        }
      }
      console.log(`Saved family "${family.name}" across separate 'families' and 'family_members' tables`);
    }
  } catch (err) {
    console.error('MongoDB addOrUpdateFamily error:', err);
  }

  // Sync to fallback file
  const idx = fallbackFamilies.findIndex(f => f.id === family.id);
  if (idx >= 0) fallbackFamilies[idx] = family;
  else fallbackFamilies.push(family);

  ensureFallbackFile();
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(fallbackFamilies, null, 2), 'utf-8');
  } catch {}

  return family;
}

/**
 * Delete family and all its members from both collections
 */
export async function deleteFamily(id: string): Promise<boolean> {
  try {
    const conn = await connectToDatabase();
    if (conn) {
      await FamilyModel.deleteOne({ id });
      await FamilyMemberModel.deleteMany({ familyId: id });
      console.log(`Deleted family "${id}" and associated members from MongoDB.`);
      return true;
    }
  } catch (err) {
    console.error('MongoDB deleteFamily error:', err);
  }

  const initialLen = fallbackFamilies.length;
  fallbackFamilies = fallbackFamilies.filter(f => f.id !== id);
  ensureFallbackFile();
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(fallbackFamilies, null, 2), 'utf-8');
  } catch {}
  return fallbackFamilies.length < initialLen;
}

/**
 * Add individual member to 'family_members' table with UUID
 */
export async function addMember(familyId: string, member: FamilyMember): Promise<FamilyMember> {
  if (!member.id) {
    member.id = crypto.randomUUID();
  }
  member.familyId = familyId;
  member.isAdopted = Boolean(member.isAdopted);

  try {
    const conn = await connectToDatabase();
    if (conn) {
      await FamilyMemberModel.findOneAndUpdate(
        { id: member.id },
        { ...member },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );

      // Reciprocal spouse linking for multiple spouses (works across any family)
      const targetSpouseIds = Array.isArray(member.spouseIds) && member.spouseIds.length > 0
        ? member.spouseIds
        : member.spouseId ? [member.spouseId] : [];

      if (targetSpouseIds.length > 0) {
        // Add member.id to all target spouses' spouseIds
        await FamilyMemberModel.updateMany(
          { id: { $in: targetSpouseIds } },
          { $addToSet: { spouseIds: member.id } }
        );
        // Also update primary spouseId on spouses if not set
        for (const sid of targetSpouseIds) {
          await FamilyMemberModel.updateOne(
            { id: sid, spouseId: { $exists: false } },
            { $set: { spouseId: member.id } }
          );
        }
      }

      return member;
    }
  } catch (err) {
    console.error('MongoDB addMember error:', err);
  }

  const fam = fallbackFamilies.find(f => f.id === familyId);
  if (!fam) throw new Error(`Family ${familyId} not found`);
  fam.members.push(member);

  const targetSpouseIds = Array.isArray(member.spouseIds) && member.spouseIds.length > 0
    ? member.spouseIds
    : member.spouseId ? [member.spouseId] : [];

  if (targetSpouseIds.length > 0) {
    fallbackFamilies.forEach(f => {
      f.members.forEach(m => {
        if (targetSpouseIds.includes(m.id)) {
          if (!m.spouseIds) m.spouseIds = m.spouseId ? [m.spouseId] : [];
          if (!m.spouseIds.includes(member.id)) m.spouseIds.push(member.id);
          if (!m.spouseId) m.spouseId = member.id;
        }
      });
    });
  }

  ensureFallbackFile();
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(fallbackFamilies, null, 2), 'utf-8');
  } catch {}

  return member;
}

/**
 * Update member in 'family_members' table
 */
export async function updateMember(
  familyId: string,
  memberId: string,
  data: Partial<FamilyMember>
): Promise<FamilyMember> {
  try {
    const conn = await connectToDatabase();
    if (conn) {
      const updated = await FamilyMemberModel.findOneAndUpdate(
        { id: memberId },
        { ...data, familyId },
        { new: true }
      ).lean();

      // Reciprocal spouse linking across families (supports multiple spouses)
      if ('spouseIds' in data || 'spouseId' in data) {
        const newSpouseIds = Array.isArray(data.spouseIds)
          ? data.spouseIds
          : data.spouseId ? [data.spouseId] : [];

        // 1. Add memberId to newly linked spouses
        if (newSpouseIds.length > 0) {
          await FamilyMemberModel.updateMany(
            { id: { $in: newSpouseIds } },
            { $addToSet: { spouseIds: memberId } }
          );
          for (const sid of newSpouseIds) {
            await FamilyMemberModel.updateOne(
              { id: sid, spouseId: { $exists: false } },
              { $set: { spouseId: memberId } }
            );
          }
        }

        // 2. Remove memberId from any spouses no longer in newSpouseIds
        await FamilyMemberModel.updateMany(
          { id: { $nin: newSpouseIds }, spouseIds: memberId },
          { $pull: { spouseIds: memberId } }
        );
        // Also unset legacy spouseId if it pointed to memberId and not in newSpouseIds
        await FamilyMemberModel.updateMany(
          { id: { $nin: newSpouseIds }, spouseId: memberId },
          { $unset: { spouseId: 1 } }
        );
      }

      if (updated) {
        return updated as any;
      }
    }
  } catch (err) {
    console.error('MongoDB updateMember error:', err);
  }

  const fam = fallbackFamilies.find(f => f.id === familyId);
  if (!fam) throw new Error(`Family ${familyId} not found`);
  const mIndex = fam.members.findIndex(m => m.id === memberId);
  if (mIndex === -1) throw new Error(`Member ${memberId} not found`);

  fam.members[mIndex] = { ...fam.members[mIndex], ...data };

  if ('spouseIds' in data || 'spouseId' in data) {
    const newSpouseIds = Array.isArray(data.spouseIds)
      ? data.spouseIds
      : data.spouseId ? [data.spouseId] : [];

    fallbackFamilies.forEach(f => {
      f.members.forEach(m => {
        if (!m.spouseIds) m.spouseIds = m.spouseId ? [m.spouseId] : [];

        if (newSpouseIds.includes(m.id)) {
          if (!m.spouseIds.includes(memberId)) m.spouseIds.push(memberId);
          if (!m.spouseId) m.spouseId = memberId;
        } else {
          m.spouseIds = m.spouseIds.filter(id => id !== memberId);
          if (m.spouseId === memberId) {
            m.spouseId = m.spouseIds[0] || undefined;
          }
        }
      });
    });
  }

  ensureFallbackFile();
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(fallbackFamilies, null, 2), 'utf-8');
  } catch {}
  return fam.members[mIndex];
}

/**
 * Delete member from 'family_members' table and clear relational references
 */
export async function deleteMember(familyId: string, memberId: string): Promise<boolean> {
  try {
    const conn = await connectToDatabase();
    if (conn) {
      await FamilyMemberModel.deleteOne({ id: memberId });

      // Clean up relationships across family_members collection (regardless of family)
      await FamilyMemberModel.updateMany(
        { spouseId: memberId },
        { $unset: { spouseId: 1 } }
      );
      await FamilyMemberModel.updateMany(
        { fatherId: memberId },
        { $unset: { fatherId: 1 } }
      );
      await FamilyMemberModel.updateMany(
        { motherId: memberId },
        { $unset: { motherId: 1 } }
      );
      return true;
    }
  } catch (err) {
    console.error('MongoDB deleteMember error:', err);
  }

  const fam = fallbackFamilies.find(f => f.id === familyId);
  if (!fam) return false;
  fam.members = fam.members.filter(m => m.id !== memberId);
  fallbackFamilies.forEach(f => {
    f.members.forEach(m => {
      if (m.spouseId === memberId) m.spouseId = undefined;
      if (m.fatherId === memberId) m.fatherId = undefined;
      if (m.motherId === memberId) m.motherId = undefined;
    });
  });

  ensureFallbackFile();
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(fallbackFamilies, null, 2), 'utf-8');
  } catch {}
  return true;
}

/**
 * Reset both 'families' and 'family_members' tables to original default 5 families with UUIDs
 */
export async function resetToDefaults(): Promise<Family[]> {
  try {
    const conn = await connectToDatabase();
    if (conn) {
      await FamilyModel.deleteMany({});
      await FamilyMemberModel.deleteMany({});

      // 1. Re-seed families table
      const familyDocs = INITIAL_FAMILIES.map(f => ({
        id: f.id,
        name: f.name,
        motto: f.motto || '',
        description: f.description || '',
        origin: f.origin || '',
        establishedYear: f.establishedYear,
        badgeColor: f.badgeColor,
      }));
      await FamilyModel.insertMany(familyDocs);

      // 2. Re-seed family_members table
      const allMemberDocs: any[] = [];
      INITIAL_FAMILIES.forEach(f => {
        (f.members || []).forEach(m => {
          allMemberDocs.push({
            ...m,
            familyId: f.id,
            isAdopted: Boolean(m.isAdopted),
          });
        });
      });
      await FamilyMemberModel.insertMany(allMemberDocs);

      console.log(
        `MongoDB reset completed: ${familyDocs.length} families in 'families' table, ${allMemberDocs.length} members in 'family_members' table.`
      );
    }
  } catch (err) {
    console.error('MongoDB resetToDefaults error:', err);
  }

  fallbackFamilies = JSON.parse(JSON.stringify(INITIAL_FAMILIES));
  ensureFallbackFile();
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(fallbackFamilies, null, 2), 'utf-8');
  } catch {}
  return fallbackFamilies;
}
