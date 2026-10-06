import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IFamilyDoc extends Document {
  id: string; // UUID v4
  name: string;
  motto?: string;
  description: string;
  origin?: string;
  establishedYear?: number;
  badgeColor?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

const FamilySchema = new Schema<IFamilyDoc>(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    motto: { type: String, default: '' },
    description: { type: String, default: '' },
    origin: { type: String, default: '' },
    establishedYear: { type: Number },
    badgeColor: { type: String, default: '#38bdf8' },
  },
  {
    timestamps: true,
    collection: 'families',
  }
);

export const FamilyModel: Model<IFamilyDoc> =
  mongoose.models.Family || mongoose.model<IFamilyDoc>('Family', FamilySchema);
