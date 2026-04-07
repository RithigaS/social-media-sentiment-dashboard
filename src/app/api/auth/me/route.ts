import { authController } from "@/server/container";

export async function GET() {
  return authController.me();
}
