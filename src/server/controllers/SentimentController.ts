import { NextResponse } from "next/server";
import { SentimentService } from "@/server/services/SentimentService";

export class SentimentController {
  constructor(private readonly sentimentService: SentimentService) {}

  async analyze(req: Request) {
    try {
      const body = (await req.json()) as { text?: string };
      const text = body.text ?? "";
      const result = this.sentimentService.analyze(text);
      return NextResponse.json(result);
    } catch (error) {
      return NextResponse.json(
        { error: error instanceof Error ? error.message : "Failed to analyze sentiment." },
        { status: 400 }
      );
    }
  }
}
