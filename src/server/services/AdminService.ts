import { PostRepository } from "@/server/repositories/PostRepository";
import { UserRepository } from "@/server/repositories/UserRepository";
import { normalizeDay } from "@/lib/dateRange";
import type { AdminAnalyticsDTO, PostDTO, SentimentSummaryDTO, TrendPointDTO, UserSentimentAnalyticsDTO } from "@/types";

export class AdminService {
  constructor(
    private readonly postRepository: PostRepository,
    private readonly userRepository: UserRepository
  ) {}

  async getAnalytics(params?: { dateFrom?: Date; dateTo?: Date }): Promise<AdminAnalyticsDTO> {
    const [usersCount, allPostsDocs] = await Promise.all([
      this.userRepository.countAll(),
      this.postRepository.findAllForAdmin(params)
    ]);

    const posts: PostDTO[] = allPostsDocs.map((doc) => ({
      id: doc._id?.toString() ?? "",
      text: doc.text,
      sentiment: doc.sentiment,
      score: doc.score,
      confidence: doc.confidence ?? 0.5,
      createdAt: new Date(doc.createdAt).toISOString()
    }));

    const summary: SentimentSummaryDTO = {
      positive: 0,
      neutral: 0,
      negative: 0,
      total: posts.length
    };
    const trendsByDay = new Map<string, TrendPointDTO>();
    const perUserMap = new Map<string, UserSentimentAnalyticsDTO>();

    for (const doc of allPostsDocs) {
      summary[doc.sentiment] += 1;

      const day = normalizeDay(doc.createdAt);
      const trend = trendsByDay.get(day) ?? {
        day,
        positive: 0,
        neutral: 0,
        negative: 0
      };
      trend[doc.sentiment] += 1;
      trendsByDay.set(day, trend);

      const username = String(doc.ownerUsername);
      const existing = perUserMap.get(username) ?? {
        username,
        total: 0,
        positive: 0,
        neutral: 0,
        negative: 0,
        lastPostAt: null
      };
      existing.total += 1;
      existing[doc.sentiment] += 1;
      const createdAtIso = new Date(doc.createdAt).toISOString();
      if (!existing.lastPostAt || createdAtIso > existing.lastPostAt) {
        existing.lastPostAt = createdAtIso;
      }
      perUserMap.set(username, existing);
    }

    const trends = Array.from(trendsByDay.values()).sort((a, b) => a.day.localeCompare(b.day));
    const perUser = Array.from(perUserMap.values()).sort((a, b) => b.total - a.total);

    return {
      summary,
      trends,
      totalUsers: usersCount,
      activeUsers: perUser.length,
      perUser
    };
  }
}
