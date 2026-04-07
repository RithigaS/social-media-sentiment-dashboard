import { PostRepository } from "@/server/repositories/PostRepository";
import { SentimentService } from "@/server/services/SentimentService";
import { normalizeDay } from "@/lib/dateRange";
import type { PostDTO, SentimentLabel, SentimentSummaryDTO, TrendPointDTO } from "@/types";

export class PostService {
  constructor(
    private readonly postRepository: PostRepository,
    private readonly sentimentService: SentimentService
  ) {}

  async addPost(ownerUsername: string, text: string) {
    const analysis = this.sentimentService.analyze(text);
    const doc = await this.postRepository.create({
      ownerUsername: ownerUsername.toLowerCase(),
      text,
      sentiment: analysis.sentiment,
      score: analysis.score,
      confidence: analysis.confidence
    });

    return this.toDTO(doc);
  }

  async addBulkPosts(ownerUsername: string, texts: string[]) {
    const sanitized = texts.map((text) => text.trim()).filter(Boolean);
    if (!sanitized.length) {
      throw new Error("No valid rows found in dataset.");
    }

    const documents = sanitized.map((text) => {
      const analysis = this.sentimentService.analyze(text);
      return {
        ownerUsername: ownerUsername.toLowerCase(),
        text,
        sentiment: analysis.sentiment,
        score: analysis.score,
        confidence: analysis.confidence
      };
    });

    const inserted = await this.postRepository.createMany(documents);
    return inserted.map((doc) => this.toDTO(doc));
  }

  async listPosts(
    ownerUsername: string,
    params?: {
      sentiment?: SentimentLabel;
      search?: string;
      dateFrom?: Date;
      dateTo?: Date;
    }
  ) {
    const docs = await this.postRepository.findAll(ownerUsername, params);
    return docs.map((doc) => this.toDTO(doc));
  }

  async listPostsForAdmin(params?: { dateFrom?: Date; dateTo?: Date }) {
    const docs = await this.postRepository.findAllForAdmin(params);
    return docs.map((doc) => this.toDTO(doc));
  }

  async deletePost(ownerUsername: string, postId: string) {
    if (!postId.trim()) {
      throw new Error("postId is required.");
    }

    return this.postRepository.deleteById(ownerUsername, postId);
  }

  async deleteAllPosts(ownerUsername: string) {
    return this.postRepository.deleteAll(ownerUsername);
  }

  async buildSummaryAndTrends(posts: PostDTO[]) {
    const summary: SentimentSummaryDTO = {
      positive: 0,
      neutral: 0,
      negative: 0,
      total: posts.length
    };

    const byDay = new Map<string, TrendPointDTO>();

    for (const post of posts) {
      summary[post.sentiment] += 1;
      const day = normalizeDay(post.createdAt);
      const existing = byDay.get(day) ?? {
        day,
        positive: 0,
        neutral: 0,
        negative: 0
      };
      existing[post.sentiment] += 1;
      byDay.set(day, existing);
    }

    const trends = Array.from(byDay.values()).sort((a, b) => a.day.localeCompare(b.day));
    return { summary, trends };
  }

  private toDTO(doc: {
    _id?: { toString: () => string };
    id?: string;
    ownerUsername?: string;
    text: string;
    sentiment: SentimentLabel;
    score: number;
    confidence?: number;
    createdAt: Date | string;
  }): PostDTO {
    const id = doc.id ?? doc._id?.toString() ?? "";
    return {
      id,
      ownerUsername: doc.ownerUsername,
      text: doc.text,
      sentiment: doc.sentiment,
      score: doc.score,
      confidence: doc.confidence ?? 0.5,
      createdAt: new Date(doc.createdAt).toISOString()
    };
  }
}
