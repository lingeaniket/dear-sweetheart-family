import mongoose, { Schema, Document, Model } from 'mongoose';
import { Gender } from '../types';

export interface IFamilyMemberDoc extends Document {
  id: string; // UUID v4
  familyId: string; // Foreign key referencing Family.id (UUID v4)
  firstName: string;
  lastName: string;
  marathiName?: string;
  maidenName?: string;
  maidenSurname?: string;
  maidenFatherName?: string;
  nickname?: string;
  gender: Gender;
  generation: number;
  isAdopted?: boolean;
  originalFatherId?: string;
  originalMotherId?: string;
  originalFatherName?: string;
  originalMotherName?: string;
  adoptionDate?: string;
  adoptionPlace?: string;
  birthDate?: string;
  birthPlace?: string;
  marriageDate?: string;
  marriagePlace?: string;
  deathDate?: string;
  deathPlace?: string;
  isLiving: boolean;
  spouseId?: string; // UUID v4 (primary spouse)
  spouseIds?: string[]; // Array of UUIDs for multiple spouses
  fatherId?: string; // UUID v4
  motherId?: string; // UUID v4
  occupation?: string;
  education?: string;
  phone?: string;
  email?: string;
  address?: string;
  bio?: string;
  avatarUrl?: string;
  photoUrl?: string;
  tags?: string[];
  createdAt?: Date;
  updatedAt?: Date;
}

const FamilyMemberSchema = new Schema<IFamilyMemberDoc>(
  {
    id: { type: String, required: true, unique: true, index: true },
    familyId: { type: String, required: true, index: true },
    firstName: { type: String, required: true },
    lastName: { type: String, default: '' },
    marathiName: { type: String },
    maidenName: { type: String },
    maidenSurname: { type: String },
    maidenFatherName: { type: String },
    nickname: { type: String },
    gender: { type: String, enum: ['male', 'female', 'other'], required: true },
    generation: { type: Number, required: true, default: 1 },
    isAdopted: { type: Boolean, default: false },
    originalFatherId: { type: String },
    originalMotherId: { type: String },
    originalFatherName: { type: String },
    originalMotherName: { type: String },
    adoptionDate: { type: String },
    adoptionPlace: { type: String },
    birthDate: { type: String },
    birthPlace: { type: String },
    marriageDate: { type: String },
    marriagePlace: { type: String },
    deathDate: { type: String },
    deathPlace: { type: String },
    isLiving: { type: Boolean, default: true },
    spouseId: { type: String },
    spouseIds: [{ type: String }],
    fatherId: { type: String },
    motherId: { type: String },
    occupation: { type: String },
    education: { type: String },
    phone: { type: String },
    email: { type: String },
    address: { type: String },
    bio: { type: String },
    avatarUrl: { type: String },
    photoUrl: { type: String },
    tags: [{ type: String }],
  },
  {
    timestamps: true,
    collection: 'family_members',
  }
);

export const FamilyMemberModel: Model<IFamilyMemberDoc> =
  mongoose.models.FamilyMember ||
  mongoose.model<IFamilyMemberDoc>('FamilyMember', FamilyMemberSchema);
