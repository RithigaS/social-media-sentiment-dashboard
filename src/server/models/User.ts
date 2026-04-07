import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const userSchema = new Schema(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true
    },
    passwordHash: {
      type: String,
      required: true
    },
    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
      required: true
    }
  },
  {
    timestamps: true
  }
);

type UserDocument = InferSchemaType<typeof userSchema>;

export type UserModelType = Model<UserDocument>;

export const UserModel: UserModelType =
  (mongoose.models.User as UserModelType) || mongoose.model<UserDocument>("User", userSchema);
