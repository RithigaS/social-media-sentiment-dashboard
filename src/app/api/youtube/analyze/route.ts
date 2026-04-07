import { youTubeController } from "@/server/container";

export const runtime = "nodejs";

export async function POST(req: Request) {
  return youTubeController.analyze(req);
}
