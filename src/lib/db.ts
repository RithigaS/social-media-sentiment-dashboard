import mongoose from "mongoose";

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  throw new Error("MONGODB_URI is not configured.");
}

let cached = (global as typeof globalThis & { mongooseConn?: Promise<typeof mongoose> }).mongooseConn;

if (!cached) {
  cached = mongoose.connect(MONGODB_URI, {
    dbName: "socialmedia-dashboard"
  });
  (global as typeof globalThis & { mongooseConn?: Promise<typeof mongoose> }).mongooseConn = cached;
}

export async function connectToDatabase() {
  return cached;
}
