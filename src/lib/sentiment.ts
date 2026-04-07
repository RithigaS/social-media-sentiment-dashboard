import type { SentimentLabel } from "@/types";
import { SentimentIntensityAnalyzer } from "vader-sentiment";

export interface SentimentResult {
  sentiment: SentimentLabel;
  score: number;
  confidence: number;
}

/**
 * VADER-based sentiment analysis with confidence output.
 * Compound score range: -1 (very negative) to 1 (very positive)
 */
export function analyzeSentiment(text: string): SentimentResult {
  const scores = SentimentIntensityAnalyzer.polarity_scores(text);
  const compound = scores.compound;
  let sentiment: SentimentLabel = "neutral";

  if (compound >= 0.05) {
    sentiment = "positive";
  } else if (compound <= -0.05) {
    sentiment = "negative";
  }

  const confidence = Math.max(scores.pos, scores.neu, scores.neg);
  const normalizedConfidence = Number(Math.min(1, Math.max(0, confidence)).toFixed(4));
  const normalizedScore = Number(compound.toFixed(4));

  return {
    sentiment,
    score: normalizedScore,
    confidence: normalizedConfidence
  };
}
