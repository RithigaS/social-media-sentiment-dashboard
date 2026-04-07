import type { PostDTO, SentimentSummaryDTO } from "@/types";
import { PostService } from "@/server/services/PostService";

function summarizePosts(posts: PostDTO[]): SentimentSummaryDTO {
  return posts.reduce<SentimentSummaryDTO>(
    (acc, post) => {
      acc.total += 1;
      acc[post.sentiment] += 1;
      return acc;
    },
    { total: 0, positive: 0, neutral: 0, negative: 0 }
  );
}

export class ReportService {
  constructor(private readonly postService: PostService) {}

  async getPostsForReport(params: {
    ownerUsername: string;
    role: "user" | "admin";
    includeAllUsers: boolean;
    dateFrom?: Date;
    dateTo?: Date;
  }) {
    if (params.role === "admin" && params.includeAllUsers) {
      return this.postService.listPostsForAdmin({
        dateFrom: params.dateFrom,
        dateTo: params.dateTo
      });
    }

    return this.postService.listPosts(params.ownerUsername, {
      dateFrom: params.dateFrom,
      dateTo: params.dateTo
    });
  }

  buildCsvReport(posts: PostDTO[]) {
    const summary = summarizePosts(posts);
    const headers = ["id", "ownerUsername", "text", "sentiment", "score", "confidence", "createdAt"];
    const escapeCsv = (value: string | number | undefined) => {
      const text = String(value ?? "");
      return `"${text.replaceAll('"', '""')}"`;
    };

    const lines = [
      `Generated At,${new Date().toISOString()}`,
      `Total,${summary.total}`,
      `Positive,${summary.positive}`,
      `Neutral,${summary.neutral}`,
      `Negative,${summary.negative}`,
      "",
      headers.join(",")
    ];

    for (const post of posts) {
      lines.push(
        [
          escapeCsv(post.id),
          escapeCsv(post.ownerUsername),
          escapeCsv(post.text),
          escapeCsv(post.sentiment),
          escapeCsv(post.score),
          escapeCsv(post.confidence),
          escapeCsv(post.createdAt)
        ].join(",")
      );
    }

    return lines.join("\n");
  }

  async buildPdfReport(posts: PostDTO[]) {
    const summary = summarizePosts(posts);
    const lines = [
      "Sentiment Report",
      `Generated: ${new Date().toLocaleString()}`,
      `Total: ${summary.total} | Positive: ${summary.positive} | Neutral: ${summary.neutral} | Negative: ${summary.negative}`,
      "Recent Posts:"
    ];

    for (const post of posts.slice(0, 32)) {
      lines.push(
        `[${new Date(post.createdAt).toLocaleDateString()}] ${post.sentiment.toUpperCase()} (${(
          post.confidence * 100
        ).toFixed(1)}%) ${post.text}`.slice(0, 120)
      );
    }

    return this.generateSimplePdf(lines);
  }

  private generateSimplePdf(lines: string[]) {
    const escapePdfText = (text: string) =>
      text.replaceAll("\\", "\\\\").replaceAll("(", "\\(").replaceAll(")", "\\)");

    const contentLines = ["BT", "/F1 11 Tf", "36 560 Td"];
    for (let i = 0; i < lines.length; i += 1) {
      const escaped = escapePdfText(lines[i]);
      contentLines.push(`(${escaped}) Tj`);
      if (i < lines.length - 1) {
        contentLines.push("0 -15 Td");
      }
    }
    contentLines.push("ET");
    const content = contentLines.join("\n");

    const objects: string[] = [];
    objects.push("1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj");
    objects.push("2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj");
    objects.push(
      "3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 842 595] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >> endobj"
    );
    objects.push("4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj");
    objects.push(`5 0 obj << /Length ${Buffer.byteLength(content, "utf8")} >> stream\n${content}\nendstream\nendobj`);

    let pdf = "%PDF-1.4\n";
    const offsets: number[] = [0];
    for (const obj of objects) {
      offsets.push(Buffer.byteLength(pdf, "utf8"));
      pdf += `${obj}\n`;
    }

    const xrefOffset = Buffer.byteLength(pdf, "utf8");
    pdf += `xref\n0 ${objects.length + 1}\n`;
    pdf += "0000000000 65535 f \n";
    for (let i = 1; i < offsets.length; i += 1) {
      pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
    }
    pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

    return Uint8Array.from(Buffer.from(pdf, "utf8"));
  }
}
