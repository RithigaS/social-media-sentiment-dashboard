import { hashPassword, verifyPassword } from "@/lib/auth";
import { UserRepository } from "@/server/repositories/UserRepository";
import type { UserRole } from "@/types";

export class AuthService {
  constructor(private readonly userRepository: UserRepository) {}

  async signup(email: string, password: string, adminInviteCode?: string) {
    const normalized = email.trim().toLowerCase();
    const rawPassword = password.trim();

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(normalized)) {
      throw new Error("Please enter a valid email address.");
    }

    if (rawPassword.length < 6) {
      throw new Error("Password must be at least 6 characters.");
    }

    const existing = await this.userRepository.findByUsername(normalized);
    if (existing) {
      throw new Error("Email is already registered.");
    }

    const userCount = await this.userRepository.countAll();
    const expectedInviteCode = process.env.ADMIN_INVITE_CODE;
    const wantsAdmin = Boolean(
      adminInviteCode?.trim() &&
        expectedInviteCode &&
        adminInviteCode.trim() === expectedInviteCode
    );

    const role: UserRole = userCount === 0 || wantsAdmin ? "admin" : "user";

    const user = await this.userRepository.create({
      username: normalized,
      passwordHash: hashPassword(rawPassword),
      role
    });

    const safeRole: UserRole = user.role === "admin" ? "admin" : "user";
    return { username: user.username, role: safeRole };
  }

  async login(email: string, password: string) {
    const normalized = email.trim().toLowerCase();
    if (!normalized) {
      throw new Error("Email is required.");
    }
    const user = await this.userRepository.findByUsername(normalized);

    if (!user || !verifyPassword(password, user.passwordHash)) {
      throw new Error("Invalid credentials.");
    }

    const role: UserRole = user.role === "admin" ? "admin" : "user";
    return { username: user.username, role };
  }
}
