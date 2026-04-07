import { normalizeDay } from "@/lib/dateRange";
import type {
  SentimentSummaryDTO,
  TrendPointDTO,
  YouTubeSentimentCommentDTO,
  YouTubeSentimentResponseDTO
} from "@/types";
import { SentimentService } from "@/server/services/SentimentService";
import { PostService } from "@/server/services/PostService";

interface YouTubeAnalyzeParams {
  ownerUsername: string;
  url: string;
  maxComments?: number;
  saveToPosts?: boolean;
}

interface YouTubeCommentThreadResponse {
  nextPageToken?: string;
  items?: Array<{
    snippet?: {
      topLevelComment?: {
        snippet?: {
          authorDisplayName?: string;
          textOriginal?: string;
          textDisplay?: string;
          publishedAt?: string;
        };
      };
    };
  }>;
}

interface YouTubeScrapedComment {
  author: string;
  text: string;
  publishedAt: string;
}

interface YouTubeInternalResponse {
  onResponseReceivedEndpoints?: unknown[];
  onResponseReceivedActions?: unknown[];
  contents?: unknown;
}

function extractVideoId(input: string) {
  try {
    const url = new URL(input.trim());
    if (url.hostname.includes("youtu.be")) {
      return url.pathname.replace("/", "").slice(0, 11);
    }
    if (url.pathname.includes("/shorts/")) {
      return url.pathname.split("/shorts/")[1]?.split("/")[0]?.slice(0, 11) ?? "";
    }
    if (url.pathname.includes("/embed/")) {
      return url.pathname.split("/embed/")[1]?.split("/")[0]?.slice(0, 11) ?? "";
    }
    const v = url.searchParams.get("v");
    return v?.slice(0, 11) ?? "";
  } catch {
    return "";
  }
}

export class YouTubeService {
  constructor(
    private readonly sentimentService: SentimentService,
    private readonly postService: PostService
  ) {}

  async analyzeFromUrl(params: YouTubeAnalyzeParams): Promise<YouTubeSentimentResponseDTO> {
    const videoId = extractVideoId(params.url);
    if (!videoId) {
      throw new Error("Invalid YouTube URL.");
    }

    const maxComments = Math.min(Math.max(params.maxComments ?? 200, 20), 1000);
    const comments = await this.fetchComments(videoId, maxComments);

    if (!comments.length) {
      throw new Error("No comments found for this video (or comments are disabled).");
    }

    const analyzed: YouTubeSentimentCommentDTO[] = comments.map((comment) => {
      const sentiment = this.sentimentService.analyze(comment.text);
      return {
        author: comment.author,
        text: comment.text,
        sentiment: sentiment.sentiment,
        score: sentiment.score,
        confidence: sentiment.confidence,
        publishedAt: comment.publishedAt
      };
    });

    if (params.saveToPosts) {
      await this.postService.addBulkPosts(
        params.ownerUsername,
        analyzed.map((item) => item.text)
      );
    }

    const summary: SentimentSummaryDTO = {
      total: analyzed.length,
      positive: 0,
      neutral: 0,
      negative: 0
    };
    const trendsMap = new Map<string, TrendPointDTO>();

    for (const row of analyzed) {
      summary[row.sentiment] += 1;
      const day = normalizeDay(row.publishedAt);
      const trend = trendsMap.get(day) ?? { day, positive: 0, neutral: 0, negative: 0 };
      trend[row.sentiment] += 1;
      trendsMap.set(day, trend);
    }

    const topPositive = [...analyzed]
      .filter((row) => row.sentiment === "positive")
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);
    const topNegative = [...analyzed]
      .filter((row) => row.sentiment === "negative")
      .sort((a, b) => a.score - b.score)
      .slice(0, 5);

    return {
      videoId,
      totalComments: analyzed.length,
      summary,
      trends: Array.from(trendsMap.values()).sort((a, b) => a.day.localeCompare(b.day)),
      topPositive,
      topNegative
    };
  }

  private async fetchComments(videoId: string, maxComments: number) {
    const envApiKey = process.env.YOUTUBE_API_KEY;
    if (envApiKey) {
      try {
        return await this.fetchCommentsUsingDataApi(videoId, envApiKey, maxComments);
      } catch {
        // fallback below
      }
    }

    return this.fetchCommentsUsingPublicVideoPage(videoId, maxComments);
  }

  private async fetchCommentsUsingDataApi(videoId: string, apiKey: string, maxComments: number) {
    const all: Array<{ author: string; text: string; publishedAt: string }> = [];
    let nextPageToken: string | undefined;

    while (all.length < maxComments) {
      const url = new URL("https://www.googleapis.com/youtube/v3/commentThreads");
      url.searchParams.set("part", "snippet");
      url.searchParams.set("videoId", videoId);
      url.searchParams.set("maxResults", "100");
      url.searchParams.set("textFormat", "plainText");
      url.searchParams.set("key", apiKey);
      if (nextPageToken) {
        url.searchParams.set("pageToken", nextPageToken);
      }

      const response = await fetch(url.toString());
      if (!response.ok) {
        throw new Error("Failed to fetch YouTube comments. Check API key/quota/video visibility.");
      }

      const json = (await response.json()) as YouTubeCommentThreadResponse;
      const comments = (json.items ?? [])
        .map((item) => item.snippet?.topLevelComment?.snippet)
        .filter(Boolean)
        .map((snippet) => ({
          author: snippet?.authorDisplayName ?? "Unknown",
          text: (snippet?.textOriginal ?? snippet?.textDisplay ?? "").trim(),
          publishedAt: snippet?.publishedAt ?? new Date().toISOString()
        }))
        .filter((row) => Boolean(row.text));

      all.push(...comments);
      if (!json.nextPageToken) {
        break;
      }
      nextPageToken = json.nextPageToken;
    }

    return all.slice(0, maxComments);
  }

  private async fetchCommentsUsingPublicVideoPage(videoId: string, maxComments: number) {
    const watchUrl = `https://www.youtube.com/watch?v=${videoId}`;
    const htmlResponse = await fetch(watchUrl, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0.0.0 Safari/537.36"
      }
    });
    if (!htmlResponse.ok) {
      throw new Error("Unable to load YouTube video page.");
    }

    const html = await htmlResponse.text();
    const apiKey = this.extractFromHtml(html, /"INNERTUBE_API_KEY":"([^"]+)"/);
    const clientVersion =
      this.extractFromHtml(html, /"INNERTUBE_CLIENT_VERSION":"([^"]+)"/) ?? "2.20240401.00.00";
    const visitorData = this.extractFromHtml(html, /"VISITOR_DATA":"([^"]+)"/);
    if (!apiKey) {
      throw new Error("Could not initialize YouTube comments fetch from this link.");
    }

    const context: Record<string, unknown> = {
      client: {
        clientName: "WEB",
        clientVersion
      }
    };
    if (visitorData) {
      (context.client as { visitorData?: string }).visitorData = visitorData;
    }

    const comments: YouTubeScrapedComment[] = [];
    const continuationQueue: string[] = [];
    const seenTokens = new Set<string>();

    const initial = await this.fetchYouTubeInternal(apiKey, {
      context,
      videoId
    });
    const initialParsed = this.extractCommentsAndContinuations(initial);
    comments.push(...initialParsed.comments);
    for (const token of initialParsed.continuations) {
      if (!seenTokens.has(token)) {
        seenTokens.add(token);
        continuationQueue.push(token);
      }
    }

    while (comments.length < maxComments && continuationQueue.length > 0) {
      const continuation = continuationQueue.shift();
      if (!continuation) {
        break;
      }

      const data = await this.fetchYouTubeInternal(apiKey, {
        context,
        continuation
      });
      const parsed = this.extractCommentsAndContinuations(data);
      comments.push(...parsed.comments);

      for (const token of parsed.continuations) {
        if (!seenTokens.has(token)) {
          seenTokens.add(token);
          continuationQueue.push(token);
        }
      }
    }

    return comments.slice(0, maxComments);
  }

  private async fetchYouTubeInternal(apiKey: string, payload: Record<string, unknown>) {
    const url = `https://www.youtube.com/youtubei/v1/next?prettyPrint=false&key=${apiKey}`;
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      throw new Error("Failed to fetch YouTube comments from video page.");
    }

    return (await response.json()) as YouTubeInternalResponse;
  }

  private extractCommentsAndContinuations(data: YouTubeInternalResponse) {
    const comments: YouTubeScrapedComment[] = [];
    const continuations: string[] = [];

    const visit = (node: unknown) => {
      if (!node || typeof node !== "object") {
        return;
      }

      const record = node as Record<string, unknown>;
      if (record.commentRenderer && typeof record.commentRenderer === "object") {
        const renderer = record.commentRenderer as Record<string, unknown>;
        const author =
          ((renderer.authorText as { simpleText?: string } | undefined)?.simpleText ??
            "Unknown") as string;

        const runs =
          (renderer.contentText as { runs?: Array<{ text?: string }> } | undefined)?.runs ?? [];
        const text = runs.map((run) => run.text ?? "").join("").trim();
        if (text) {
          comments.push({
            author,
            text,
            publishedAt: new Date().toISOString()
          });
        }
      }

      const continuationToken =
        ((record.continuationCommand as { token?: string } | undefined)?.token ??
          (record.nextContinuationData as { continuation?: string } | undefined)?.continuation ??
          (record.reloadContinuationData as { continuation?: string } | undefined)
            ?.continuation) as string | undefined;
      if (continuationToken) {
        continuations.push(continuationToken);
      }

      for (const value of Object.values(record)) {
        if (Array.isArray(value)) {
          for (const item of value) {
            visit(item);
          }
        } else if (value && typeof value === "object") {
          visit(value);
        }
      }
    };

    visit(data);
    return { comments, continuations };
  }

  private extractFromHtml(html: string, regex: RegExp) {
    const match = html.match(regex);
    return match?.[1] ?? null;
  }
}
