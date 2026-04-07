import { PostModel } from "@/server/models/Post";
import type { SentimentLabel } from "@/types";

export class PostRepository {
  async create(input: {
    ownerUsername: string;
    text: string;
    sentiment: SentimentLabel;
    score: number;
    confidence: number;
  }) {
    return PostModel.create(input);
  }

  async createMany(
    input: {
      ownerUsername: string;
      text: string;
      sentiment: SentimentLabel;
      score: number;
      confidence: number;
    }[]
  ) {
    return PostModel.insertMany(input);
  }

  async findAll(
    ownerUsername: string,
    query?: { sentiment?: SentimentLabel; search?: string; dateFrom?: Date; dateTo?: Date }
  ) {
    const filter: Record<string, unknown> = { ownerUsername: ownerUsername.toLowerCase() };
    if (query?.sentiment) {
      filter.sentiment = query.sentiment;
    }

    if (query?.search) {
      filter.text = { $regex: query.search, $options: "i" };
    }

    if (query?.dateFrom || query?.dateTo) {
      filter.createdAt = {};
      if (query.dateFrom) {
        (filter.createdAt as { $gte?: Date }).$gte = query.dateFrom;
      }
      if (query.dateTo) {
        (filter.createdAt as { $lte?: Date }).$lte = query.dateTo;
      }
    }

    return PostModel.find(filter).sort({ createdAt: -1 }).lean();
  }

  async findAllForAdmin(query?: { dateFrom?: Date; dateTo?: Date }) {
    const filter: Record<string, unknown> = {};
    if (query?.dateFrom || query?.dateTo) {
      filter.createdAt = {};
      if (query.dateFrom) {
        (filter.createdAt as { $gte?: Date }).$gte = query.dateFrom;
      }
      if (query.dateTo) {
        (filter.createdAt as { $lte?: Date }).$lte = query.dateTo;
      }
    }

    return PostModel.find(filter).sort({ createdAt: -1 }).lean();
  }

  async deleteById(ownerUsername: string, postId: string) {
    const result = await PostModel.deleteOne({
      _id: postId,
      ownerUsername: ownerUsername.toLowerCase()
    });
    return result.deletedCount > 0;
  }

  async deleteAll(ownerUsername: string) {
    const result = await PostModel.deleteMany({ ownerUsername: ownerUsername.toLowerCase() });
    return result.deletedCount ?? 0;
  }

  async findByOwnerSince(ownerUsername: string, since: Date) {
    return PostModel.find({
      ownerUsername: ownerUsername.toLowerCase(),
      createdAt: { $gte: since }
    }).lean();
  }
}
