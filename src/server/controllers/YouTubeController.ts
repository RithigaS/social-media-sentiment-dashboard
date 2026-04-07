import { NextResponse } from "next/server";
import { verifySession } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { YouTubeService } from "@/server/services/YouTubeService";

export class YouTubeController {
  constructor(private readonly youTubeService: YouTubeService) {}

  async analyze(req: Request) {
    try {
      const session = await verifySession();
      if (!session) {
        return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
      }

      await connectToDatabase();
      const body = (await req.json()) as {
        url?: string;
        maxComments?: number;
        saveToPosts?: boolean;
      };

      if (!body.url) {
        return NextResponse.json({ error: "YouTube URL is required." }, { status: 400 });
      }

      const data = await this.youTubeService.analyzeFromUrl({
        ownerUsername: session.username,
        url: body.url,
        maxComments: body.maxComments,
        saveToPosts: body.saveToPosts
      });

      return NextResponse.json(data);
    } catch (error) {
      return NextResponse.json(
        { error: error instanceof Error ? error.message : "Failed to analyze YouTube comments." },
        { status: 400 }
      );
    }
  }
}
