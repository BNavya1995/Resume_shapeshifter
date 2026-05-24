import { AppError, ErrorCode } from "@/lib/errors";

type Bucket = { resetAt: number; count: number };

const globalBuckets = globalThis as unknown as {
  __rateLimitBuckets?: Map<string, Bucket>;
};

function getBuckets(): Map<string, Bucket> {
  if (!globalBuckets.__rateLimitBuckets) {
    globalBuckets.__rateLimitBuckets = new Map();
  }
  return globalBuckets.__rateLimitBuckets;
}

export function getClientIp(request: Request): string {
  // Prefer the first forwarded IP when present (Vercel, proxies).
  const forwardedFor = request.headers.get("x-forwarded-for")?.trim();
  if (forwardedFor) return forwardedFor.split(",")[0]!.trim();

  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  return "unknown";
}

export function assertRateLimitAllowed(options: {
  key: string;
  limit: number;
  windowMs: number;
  now?: number;
}): void {
  const now = options.now ?? Date.now();
  const buckets = getBuckets();
  const bucket = buckets.get(options.key);

  if (!bucket || bucket.resetAt <= now) {
    buckets.set(options.key, { resetAt: now + options.windowMs, count: 1 });
    return;
  }

  bucket.count += 1;
  if (bucket.count > options.limit) {
    throw new AppError(
      ErrorCode.RATE_LIMITED,
      "Too many requests. Please wait and try again.",
      {
        details: {
          limit: options.limit,
          windowMs: options.windowMs,
          resetAt: bucket.resetAt,
        },
      },
    );
  }
}

