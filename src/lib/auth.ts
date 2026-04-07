import crypto from "crypto";
import { cookies } from "next/headers";
import type { UserRole } from "@/types";

const COOKIE_NAME = "sm_session";
const SESSION_SECRET = process.env.SESSION_SECRET ?? "dev-secret-change-me";

function sign(value: string) {
  return crypto.createHmac("sha256", SESSION_SECRET).update(value).digest("hex");
}

function encodeSessionPayload(payload: { username: string; role: UserRole }) {
  return Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
}

function decodeSessionPayload(encoded: string): { username: string; role: UserRole } | null {
  try {
    const raw = Buffer.from(encoded, "base64url").toString("utf8");
    const parsed = JSON.parse(raw) as { username?: string; role?: string };
    if (!parsed.username || (parsed.role !== "user" && parsed.role !== "admin")) {
      return null;
    }
    return { username: parsed.username, role: parsed.role };
  } catch {
    return null;
  }
}

export function hashPassword(password: string) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, storedHash: string) {
  const [salt, hash] = storedHash.split(":");
  if (!salt || !hash) {
    return false;
  }

  const derivedHash = crypto.scryptSync(password, salt, 64);
  const storedBuffer = Buffer.from(hash, "hex");
  if (storedBuffer.length !== derivedHash.length) {
    return false;
  }

  return crypto.timingSafeEqual(storedBuffer, derivedHash);
}

export async function setSession(username: string, role: UserRole) {
  const payload = encodeSessionPayload({ username, role });
  const token = `${payload}.${sign(payload)}`;
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/"
  });
}

export async function clearSession() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}

export async function verifySession() {
  const cookieStore = await cookies();
  const session = cookieStore.get(COOKIE_NAME)?.value;
  if (!session) {
    return null;
  }

  const [encodedPayload, signature] = session.split(".");
  if (!encodedPayload || !signature) {
    return null;
  }

  if (sign(encodedPayload) !== signature) {
    return null;
  }

  const payload = decodeSessionPayload(encodedPayload);
  if (!payload) {
    return null;
  }

  return payload;
}
