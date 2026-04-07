import { PostRepository } from "@/server/repositories/PostRepository";

const lastAlertMap = new Map<string, number>();

interface AlertPayload {
  ownerEmail: string;
  totalPostsInWindow: number;
  negativePostsInWindow: number;
  negativeRatio: number;
  windowHours: number;
  triggeredAt: string;
}

export class AlertService {
  constructor(private readonly postRepository: PostRepository) {}

  async evaluateNegativeSpike(ownerUsername: string) {
    const threshold = Number(process.env.ALERT_NEGATIVE_THRESHOLD ?? "0.6");
    const minPosts = Number(process.env.ALERT_MIN_POSTS ?? "20");
    const windowHours = Number(process.env.ALERT_WINDOW_HOURS ?? "24");
    const cooldownMinutes = Number(process.env.ALERT_COOLDOWN_MINUTES ?? "60");

    const since = new Date(Date.now() - windowHours * 60 * 60 * 1000);
    const recentPosts = await this.postRepository.findByOwnerSince(ownerUsername, since);

    if (recentPosts.length < minPosts) {
      return { triggered: false };
    }

    const negativeCount = recentPosts.filter((post) => post.sentiment === "negative").length;
    const ratio = negativeCount / recentPosts.length;
    if (ratio < threshold) {
      return { triggered: false };
    }

    const cooldownMs = cooldownMinutes * 60 * 1000;
    const now = Date.now();
    const key = ownerUsername.toLowerCase();
    const looksLikeEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(key);
    if (!looksLikeEmail) {
      return { triggered: false };
    }
    const lastTriggered = lastAlertMap.get(key) ?? 0;
    if (now - lastTriggered < cooldownMs) {
      return { triggered: false };
    }

    const payload: AlertPayload = {
      ownerEmail: key,
      totalPostsInWindow: recentPosts.length,
      negativePostsInWindow: negativeCount,
      negativeRatio: Number(ratio.toFixed(4)),
      windowHours,
      triggeredAt: new Date(now).toISOString()
    };

    const results = await Promise.allSettled([
      this.sendWebhookAlert(payload),
      this.sendSlackAlert(payload),
      this.sendEmailAlert(payload)
    ]);

    const anySuccess = results.some((res) => res.status === "fulfilled" && res.value === true);
    if (anySuccess) {
      lastAlertMap.set(key, now);
    }

    return { triggered: anySuccess, payload };
  }

  private async sendWebhookAlert(payload: AlertPayload) {
    const url = process.env.ALERT_WEBHOOK_URL;
    if (!url) {
      return false;
    }

    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        event: "negative_sentiment_spike",
        ...payload
      })
    });

    return response.ok;
  }

  private async sendSlackAlert(payload: AlertPayload) {
    const url = process.env.SLACK_WEBHOOK_URL;
    if (!url) {
      return false;
    }

    const percentage = (payload.negativeRatio * 100).toFixed(1);
    const message = `Negative sentiment spike for ${payload.ownerEmail}: ${percentage}% negatives in last ${payload.windowHours}h (${payload.negativePostsInWindow}/${payload.totalPostsInWindow}).`;

    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: message })
    });

    return response.ok;
  }

  private async sendEmailAlert(payload: AlertPayload) {
    const emailWebhookUrl = process.env.ALERT_EMAIL_WEBHOOK_URL;
    const resendApiKey = process.env.RESEND_API_KEY;
    const emailFrom = process.env.ALERT_EMAIL_FROM;
    if (!emailWebhookUrl && !(resendApiKey && emailFrom)) {
      return false;
    }

    const ratioPercent = (payload.negativeRatio * 100).toFixed(1);
    const subject = `Negative Sentiment Spike: ${payload.ownerEmail}`;
    const text = [
      `Email: ${payload.ownerEmail}`,
      `Window: last ${payload.windowHours} hours`,
      `Negative ratio: ${ratioPercent}%`,
      `Negative posts: ${payload.negativePostsInWindow}`,
      `Total posts: ${payload.totalPostsInWindow}`,
      `Triggered at: ${payload.triggeredAt}`
    ].join("\n");

    if (resendApiKey && emailFrom) {
      const resendResponse = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${resendApiKey}`
        },
        body: JSON.stringify({
          from: emailFrom,
          to: payload.ownerEmail,
          subject,
          text
        })
      });

      if (resendResponse.ok) {
        return true;
      }
    }

    if (!emailWebhookUrl) {
      return false;
    }

    const webhookResponse = await fetch(emailWebhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        to: payload.ownerEmail,
        subject,
        text
      })
    });

    return webhookResponse.ok;
  }
}
