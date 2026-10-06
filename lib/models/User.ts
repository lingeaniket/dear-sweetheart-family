import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IUserDoc extends Document {
  username: string;
  password?: string;
  name: string;
  role: 'admin' | 'viewer';
}

const UserSchema: Schema = new Schema(
  {
    username: {
      type: String,
      required: true,
      unique: true,
    },
    password: {
      type: String,
      required: true,
    },
    name: {
      type: String,
      default: 'Administrator',
    },
    role: {
      type: String,
      enum: ['admin', 'viewer'],
      default: 'admin',
    },
  },
  { timestamps: true }
);

export const UserModel: Model<IUserDoc> =
  mongoose.models.User || mongoose.model<IUserDoc>('User', UserSchema);
