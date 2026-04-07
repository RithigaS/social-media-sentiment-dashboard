export type SentimentLabel = "positive" | "negative" | "neutral";
export type UserRole = "user" | "admin";

export interface PostDTO {
  id: string;
  ownerUsername?: string;
  text: string;
  sentiment: SentimentLabel;
  score: number;
  confidence: number;
  createdAt: string;
}

export interface SentimentSummaryDTO {
  positive: number;
  negative: number;
  neutral: number;
  total: number;
}

export interface TrendPointDTO {
  day: string;
  positive: number;
  negative: number;
  neutral: number;
}

export interface UserSentimentAnalyticsDTO {
  username: string;
  total: number;
  positive: number;
  neutral: number;
  negative: number;
  lastPostAt: string | null;
}

export interface AdminAnalyticsDTO {
  summary: SentimentSummaryDTO;
  trends: TrendPointDTO[];
  totalUsers: number;
  activeUsers: number;
  perUser: UserSentimentAnalyticsDTO[];
}

export interface DateRangeFilter {
  dateFrom?: string;
  dateTo?: string;
}

export interface YouTubeSentimentCommentDTO {
  author: string;
  text: string;
  sentiment: SentimentLabel;
  score: number;
  confidence: number;
  publishedAt: string;
}

export interface YouTubeSentimentResponseDTO {
  videoId: string;
  totalComments: number;
  summary: SentimentSummaryDTO;
  trends: TrendPointDTO[];
  topPositive: YouTubeSentimentCommentDTO[];
  topNegative: YouTubeSentimentCommentDTO[];
}
