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
  generation: number; // 1, 2, 3, 4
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

export type KinshipType = 'founder' | 'blood' | 'spouse' | 'adopted' | 'unlinked';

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
