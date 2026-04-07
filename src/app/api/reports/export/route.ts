import { reportController } from "@/server/container";

export const runtime = "nodejs";

export async function GET(req: Request) {
  return reportController.export(req);
}
