import { authController } from "@/server/container";

export async function POST(req: Request) {
  return authController.login(req);
}
