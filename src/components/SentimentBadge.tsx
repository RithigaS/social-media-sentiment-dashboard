import type { SentimentLabel } from "@/types";
import clsx from "clsx";

const badgeStyles: Record<SentimentLabel, string> = {
  positive: "bg-green-100 text-green-700",
  neutral: "bg-yellow-100 text-yellow-700",
  negative: "bg-red-100 text-red-700"
};

export function SentimentBadge({ sentiment }: { sentiment: SentimentLabel }) {
  return (
    <span className={clsx("rounded-full px-2.5 py-1 text-xs font-medium capitalize", badgeStyles[sentiment])}>
      {sentiment}
    </span>
  );
}
