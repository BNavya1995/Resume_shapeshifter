"use client";

import { AlertBanner } from "@/components/AlertBanner";
import {
  getUnconfirmedHighRiskBulletIds,
  listBulletsNeedingReview,
} from "@/lib/guardrails";
import type { TailoredResume } from "@/lib/schemas";

interface RiskReviewBannerProps {
  tailored: TailoredResume;
  userConfirmations?: Record<string, boolean>;
}

export function RiskReviewBanner({
  tailored,
  userConfirmations = {},
}: RiskReviewBannerProps) {
  const reviewIds = listBulletsNeedingReview(tailored);
  const unconfirmedRisky = getUnconfirmedHighRiskBulletIds(
    tailored,
    userConfirmations,
  );

  if (reviewIds.length === 0) {
    return null;
  }

  return (
    <AlertBanner variant={unconfirmedRisky.length > 0 ? "warning" : "info"}>
      {reviewIds.length} bullet{reviewIds.length === 1 ? "" : "s"} flagged for
      review
      {unconfirmedRisky.length > 0
        ? ` (${unconfirmedRisky.length} high-risk not yet confirmed).`
        : "."}{" "}
      Confirm each item below before exporting.
    </AlertBanner>
  );
}
