import { analyzeSentiment } from "@/lib/sentiment";

export class SentimentService {
  analyze(text: string) {
    if (!text.trim()) {
      throw new Error("Text is required for sentiment analysis.");
    }

    return analyzeSentiment(text);
  }
}
