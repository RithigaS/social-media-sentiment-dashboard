import { UserModel } from "@/server/models/User";
import type { UserRole } from "@/types";

export class UserRepository {
  async findByUsername(username: string) {
    return UserModel.findOne({ username: username.toLowerCase() }).lean();
  }

  async create(input: { username: string; passwordHash: string; role: UserRole }) {
    return UserModel.create({
      username: input.username.toLowerCase(),
      passwordHash: input.passwordHash,
      role: input.role
    });
  }

  async countAll() {
    return UserModel.countDocuments();
  }
}
