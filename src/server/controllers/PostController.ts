import { NextResponse } from "next/server";
import { verifySession } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { parseDateRange } from "@/lib/dateRange";
import type { SentimentLabel } from "@/types";
import { PostService } from "@/server/services/PostService";
import { AlertService } from "@/server/services/AlertService";

export class PostController {
  constructor(
    private readonly postService: PostService,
    private readonly alertService: AlertService
  ) {}

  async list(req: Request) {
    try {
      const session = await verifySession();
      if (!session) {
        return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
      }

      await connectToDatabase();
      const { searchParams } = new URL(req.url);
      const sentiment = searchParams.get("sentiment") as SentimentLabel | null;
      const search = searchParams.get("search") ?? undefined;
      const { from, to } = parseDateRange(
        searchParams.get("dateFrom"),
        searchParams.get("dateTo")
      );

      const posts = await this.postService.listPosts(session.username, {
        sentiment: sentiment && sentiment !== "all" ? sentiment : undefined,
        search,
        dateFrom: from,
        dateTo: to
      });
      const analytics = await this.postService.buildSummaryAndTrends(posts);

      return NextResponse.json({ posts, ...analytics });
    } catch (error) {
      return NextResponse.json(
        { error: error instanceof Error ? error.message : "Failed to fetch posts." },
        { status: 500 }
      );
    }
  }

  async create(req: Request) {
    try {
      const session = await verifySession();
      if (!session) {
        return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
      }

      await connectToDatabase();
      const body = (await req.json()) as { text?: string; texts?: string[] };

      if (Array.isArray(body.texts)) {
        const posts = await this.postService.addBulkPosts(session.username, body.texts);
        void this.alertService.evaluateNegativeSpike(session.username).catch(() => undefined);
        return NextResponse.json({ posts }, { status: 201 });
      }

      if (!body.text) {
        return NextResponse.json({ error: "text or texts is required." }, { status: 400 });
      }

      const post = await this.postService.addPost(session.username, body.text);
      void this.alertService.evaluateNegativeSpike(session.username).catch(() => undefined);
      return NextResponse.json({ post }, { status: 201 });
    } catch (error) {
      return NextResponse.json(
        { error: error instanceof Error ? error.message : "Failed to create post." },
        { status: 400 }
      );
    }
  }

  async remove(req: Request) {
    try {
      const session = await verifySession();
      if (!session) {
        return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
      }

      await connectToDatabase();
      const { searchParams } = new URL(req.url);
      const postId = searchParams.get("postId");

      if (postId) {
        const deleted = await this.postService.deletePost(session.username, postId);
        if (!deleted) {
          return NextResponse.json({ error: "Post not found." }, { status: 404 });
        }

        return NextResponse.json({ ok: true, deletedCount: 1 });
      }

      const deletedCount = await this.postService.deleteAllPosts(session.username);
      return NextResponse.json({ ok: true, deletedCount });
    } catch (error) {
      return NextResponse.json(
        { error: error instanceof Error ? error.message : "Failed to delete posts." },
        { status: 400 }
      );
    }
  }
}
