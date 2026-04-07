import { authController } from "@/server/container";

export async function POST() {
  return authController.logout();
}
