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
  spouseId?: string; // ID of spouse
  fatherId?: string; // ID of father
  motherId?: string; // ID of mother
  occupation?: string;
  education?: string;
  phone?: string;
  email?: string;
  address?: string;
  bio?: string;
  isAdopted?: boolean;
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
