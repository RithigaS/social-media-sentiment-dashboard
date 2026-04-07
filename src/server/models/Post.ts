import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const postSchema = new Schema(
  {
    ownerUsername: {
      type: String,
      required: true,
      index: true,
      trim: true,
      lowercase: true
    },
    text: {
      type: String,
      required: true,
      trim: true
    },
    sentiment: {
      type: String,
      enum: ["positive", "negative", "neutral"],
      required: true
    },
    score: {
      type: Number,
      required: true
    },
    confidence: {
      type: Number,
      required: true,
      default: 0.5,
      min: 0,
      max: 1
    }
  },
  {
    timestamps: true
  }
);

postSchema.index({ ownerUsername: 1, createdAt: -1 });

type PostDocument = InferSchemaType<typeof postSchema>;

export type PostModelType = Model<PostDocument>;

export const PostModel: PostModelType =
  (mongoose.models.Post as PostModelType) || mongoose.model<PostDocument>("Post", postSchema);
