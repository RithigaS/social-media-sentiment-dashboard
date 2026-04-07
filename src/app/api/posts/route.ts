import { postController } from "@/server/container";

export const runtime = "nodejs";

export async function GET(req: Request) {
  return postController.list(req);
}

export async function POST(req: Request) {
  return postController.create(req);
}

export async function DELETE(req: Request) {
  return postController.remove(req);
}
