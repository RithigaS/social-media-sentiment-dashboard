import { sentimentController } from "@/server/container";

export async function POST(req: Request) {
  return sentimentController.analyze(req);
}
