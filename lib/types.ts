export type Gender = 'male' | 'female' | 'other';

export interface FamilyMember {
  id: string;
  familyId: string;
  firstName: string;
  lastName: string;
  marathiName?: string; // नाव मराठीत (e.g. राजीव कपूर)
  maidenName?: string;
  maidenSurname?: string; // माहेरचे आडनाव (Surname before marriage)
  maidenFatherName?: string; // माहेरचे वडिलांचे नाव (Father's name before marriage - optional)
  nickname?: string;
  gender: Gender;
  generation: number; // 1, 2, 3, 4, 5, 6
  birthDate?: string;
  birthPlace?: string;
  marriageDate?: string; // विवाह दिनांक (e.g. 1985-11-20)
  marriagePlace?: string; // विवाह स्थळ (e.g. पुणे, महाराष्ट्र)
  deathDate?: string; // empty if alive
  deathPlace?: string; // निधन स्थळ (e.g. मुंबई)
  isLiving: boolean;
  spouseId?: string; // Legacy ID of primary spouse
  spouseIds?: string[]; // IDs of multiple spouses / partners
  fatherId?: string; // ID of father
  motherId?: string; // ID of mother
  occupation?: string;
  education?: string;
  phone?: string;
  email?: string;
  address?: string;
  bio?: string;
  isAdopted?: boolean;
  originalFatherId?: string; // ID of biological/original father (from tree members)
  originalMotherId?: string; // ID of biological/original mother (from tree members)
  originalFatherName?: string; // Name of biological/original father (custom text)
  originalMotherName?: string; // Name of biological/original mother (custom text)
  adoptionDate?: string; // Date of adoption
  adoptionPlace?: string; // Place of adoption
  avatarUrl?: string;
  photoUrl?: string;
  tags?: string[];
}

export interface Family {
  id: string;
  name: string;
  motto?: string;
  description: string;
  origin?: string;
  establishedYear?: number;
  badgeColor?: string;
  members: FamilyMember[];
}

export interface AuthUser {
  id: string;
  username: string;
  name: string;
  role: 'admin' | 'viewer';
}

export type KinshipType = 'founder' | 'blood' | 'spouse' | 'in-law' | 'adopted' | 'unlinked';

export function getSpouseIds(member?: FamilyMember | null): string[] {
  if (!member) return [];
  const list: string[] = [];
  if (Array.isArray(member.spouseIds)) {
    for (const sid of member.spouseIds) {
      if (sid && !list.includes(sid)) list.push(sid);
    }
  }
  if (member.spouseId && !list.includes(member.spouseId)) {
    list.unshift(member.spouseId);
  }
  return list;
}

export function getKinshipType(member: FamilyMember): KinshipType {
  if (member.generation === 1) {
    return 'founder';
  }
  if (member.isAdopted) {
    return 'adopted';
  }
  if (member.fatherId || member.motherId) {
    return 'blood';
  }
  if (getSpouseIds(member).length > 0) {
    return 'spouse';
  }
  return 'unlinked';
}

/**
 * Context-aware kinship calculation:
 * - Blood relative in natal family (or descendant of family member)
 * - In-law in spouse's family
 */
export function getKinshipInFamily(
  member: FamilyMember,
  currentFamilyId?: string,
  allFamilies: Family[] = []
): KinshipType {
  if (member.isAdopted) return 'adopted';

  const memberFamId = member.familyId;
  const isViewingNatalFamily = !currentFamilyId || memberFamId === currentFamilyId;

  if (isViewingNatalFamily) {
    if (member.generation === 1 && !member.fatherId && !member.motherId) {
      return 'founder';
    }
    if (member.fatherId || member.motherId) {
      return 'blood';
    }
    if (member.generation === 1) {
      return 'founder';
    }
    if (getSpouseIds(member).length > 0) {
      return 'spouse';
    }
    return 'unlinked';
  }

  // Cross-family view:
  // If this member is a descendant (child, grandchild) of a member from currentFamilyId:
  const allMembers = allFamilies.flatMap(f => f.members);
  if (checkIfDescendantOfFamily(member, currentFamilyId, allMembers)) {
    return 'blood';
  }

  // Otherwise, they are in-law by marriage in the cross family
  return 'in-law';
}

function checkIfDescendantOfFamily(
  member: FamilyMember,
  targetFamilyId: string,
  allMembers: FamilyMember[],
  visited = new Set<string>()
): boolean {
  if (!member || visited.has(member.id)) return false;
  visited.add(member.id);

  if (member.fatherId) {
    const dad = allMembers.find(m => m.id === member.fatherId);
    if (dad) {
      if (dad.familyId === targetFamilyId) return true;
      if (checkIfDescendantOfFamily(dad, targetFamilyId, allMembers, visited)) return true;
    }
  }
  if (member.motherId) {
    const mom = allMembers.find(m => m.id === member.motherId);
    if (mom) {
      if (mom.familyId === targetFamilyId) return true;
      if (checkIfDescendantOfFamily(mom, targetFamilyId, allMembers, visited)) return true;
    }
  }
  return false;
}

/**
 * Helper to detect cross-cousin marriage:
 * Marriage between children of brother and sister (मामाची मुलगी / मामाचा मुलगा / Cross-Cousin marriage)
 */
export function isCrossCousinMarriage(
  member1: FamilyMember,
  member2: FamilyMember,
  allMembers: FamilyMember[]
): boolean {
  if (!member1 || !member2) return false;

  // Parents of member1
  const m1Parents = [
    member1.fatherId ? allMembers.find(m => m.id === member1.fatherId) : null,
    member1.motherId ? allMembers.find(m => m.id === member1.motherId) : null,
  ].filter(Boolean) as FamilyMember[];

  // Parents of member2
  const m2Parents = [
    member2.fatherId ? allMembers.find(m => m.id === member2.fatherId) : null,
    member2.motherId ? allMembers.find(m => m.id === member2.motherId) : null,
  ].filter(Boolean) as FamilyMember[];

  // Check if any parent of m1 is brother/sister to any parent of m2
  for (const p1 of m1Parents) {
    for (const p2 of m2Parents) {
      if (p1.id === p2.id) continue;
      // Are p1 and p2 siblings (share same father or mother)?
      const sameFather = p1.fatherId && p2.fatherId && p1.fatherId === p2.fatherId;
      const sameMother = p1.motherId && p2.motherId && p1.motherId === p2.motherId;
      if (sameFather || sameMother) {
        // Cross-cousin specifically: one is male (brother), one is female (sister)
        if (
          (p1.gender === 'male' && p2.gender === 'female') ||
          (p1.gender === 'female' && p2.gender === 'male')
        ) {
          return true;
        }
      }
    }
  }

  return false;
}

/**
 * Return gender-accurate Marathi kinship term for cross-cousin:
 * 'मामाचा मुलगा' for male, 'मामाची मुलगी' for female
 */
export function getCrossCousinMarathiLabel(targetMember?: FamilyMember | null): string {
  if (!targetMember) return 'मामे-भाचे नाते';
  return targetMember.gender === 'male' ? 'मामाचा मुलगा' : 'मामाची मुलगी';
}

/**
 * Helper to detect two sisters married to two brothers of same family:
 * (दोन बहिणी एकाच घरातील दोन भावांना दिलेल्या आहेत)
 */
export function checkBrothersMarriedToSisters(
  member: FamilyMember,
  allMembers: FamilyMember[]
): { isMatch: boolean; details?: string; partnerPairName?: string } {
  const spouseIds = getSpouseIds(member);
  if (spouseIds.length === 0) return { isMatch: false };

  const memberSpouse = allMembers.find(m => m.id === spouseIds[0]);
  if (!memberSpouse) return { isMatch: false };

  // Find siblings of member
  const memberSiblings = allMembers.filter(m => {
    if (m.id === member.id) return false;
    const sameFather = member.fatherId && m.fatherId && member.fatherId === m.fatherId;
    const sameMother = member.motherId && m.motherId && member.motherId === m.motherId;
    return Boolean(sameFather || sameMother);
  });

  // Find siblings of spouse
  const spouseSiblings = allMembers.filter(m => {
    if (m.id === memberSpouse.id) return false;
    const sameFather = memberSpouse.fatherId && m.fatherId && memberSpouse.fatherId === m.fatherId;
    const sameMother = memberSpouse.motherId && m.motherId && memberSpouse.motherId === m.motherId;
    return Boolean(sameFather || sameMother);
  });

  // Check if any sibling of member is married to any sibling of spouse
  for (const sib of memberSiblings) {
    const sibSpouseIds = getSpouseIds(sib);
    for (const spSib of spouseSiblings) {
      if (sibSpouseIds.includes(spSib.id)) {
        const isMemberMale = member.gender === 'male';
        const isSpouseFemale = memberSpouse.gender === 'female';
        const label = isMemberMale && isSpouseFemale
          ? `Brothers married to sisters (दोन भाऊ - दोन बहिणींशी विवाह / साडूभाऊ)`
          : `Sisters married to brothers of same family (दोन बहिणी एकाच घरात - जावा / Co-sisters)`;
        return {
          isMatch: true,
          details: label,
          partnerPairName: `${sib.firstName} & ${spSib.firstName}`,
        };
      }
    }
  }

  return { isMatch: false };
}
