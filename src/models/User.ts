import { Schema, model, Types } from "mongoose";

export type AppRole = "admin" | "taker" | "super_admin";

export interface IUser {
  _id: Types.ObjectId;
  legacyId?: string;          // original Supabase auth.users uuid (kept for migration)
  email: string;
  passwordHash: string;
  displayName?: string;
  roles: AppRole[];
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    legacyId: { type: String, index: true, sparse: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    displayName: String,
    roles: {
      type: [String],
      enum: ["admin", "taker", "super_admin"],
      default: ["taker"],
    },
  },
  { timestamps: true }
);

userSchema.methods.toJSON = function () {
  const o = this.toObject();
  delete o.passwordHash;
  return o;
};

export const User = model<IUser>("User", userSchema);
