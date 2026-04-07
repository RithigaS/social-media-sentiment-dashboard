import { adminController } from "@/server/container";

export async function GET(req: Request) {
  return adminController.analytics(req);
}
