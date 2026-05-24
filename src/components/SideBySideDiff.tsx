"use client";

import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import {
  getBulletId,
  isHighRisk,
  needsReview,
} from "@/lib/guardrails";
import type {
  ConfidenceLevel,
  TailoredBullet,
  TailoredResume,
} from "@/lib/schemas";
import { cn } from "@/lib/utils";

interface SideBySideDiffProps {
  tailored: TailoredResume;
  userConfirmations?: Record<string, boolean>;
  onConfirmationsChange?: (confirmations: Record<string, boolean>) => void;
  className?: string;
}

function confidenceVariant(
  level: ConfidenceLevel,
): "success" | "warning" | "danger" {
  switch (level) {
    case "high":
      return "success";
    case "medium":
      return "warning";
    default:
      return "danger";
  }
}

function confidenceLabel(level: ConfidenceLevel): string {
  return `${level.charAt(0).toUpperCase()}${level.slice(1)} confidence`;
}

function isChanged(bullet: TailoredBullet): boolean {
  return bullet.original.trim() !== bullet.tailored.trim();
}

interface BulletRowProps {
  bullet: TailoredBullet;
  bulletId: string;
  confirmed: boolean;
  onToggleConfirm?: (id: string, checked: boolean) => void;
}

function BulletRow({
  bullet,
  bulletId,
  confirmed,
  onToggleConfirm,
}: BulletRowProps) {
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);
  const changed = isChanged(bullet);
  const review = needsReview(bullet);
  const highRisk = isHighRisk(bullet);
  const showConfirm = review && onToggleConfirm;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(bullet.tailored);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1200);
    } catch {
      // Ignore (P5-UX-06). Browser may deny clipboard or require HTTPS.
      setCopied(false);
    }
  };

  return (
    <article
      className={cn(
        "rounded-lg border p-4",
        highRisk && bullet.riskFlag?.trim()
          ? "border-red-500/40 bg-red-500/5"
          : review
            ? "border-amber-500/30 bg-amber-500/5"
            : changed
              ? "border-foreground/15 bg-foreground/[0.02]"
              : "border-foreground/10",
      )}
    >
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Badge variant={confidenceVariant(bullet.confidence)}>
          {confidenceLabel(bullet.confidence)}
        </Badge>
        {!changed && (
          <Badge variant="muted">Unchanged</Badge>
        )}
        {changed && !review && (
          <Badge variant="default">Revised</Badge>
        )}
        {review && (
          <Badge variant={highRisk ? "danger" : "warning"}>
            Needs review
          </Badge>
        )}
      </div>

      {bullet.riskFlag?.trim() && (
        <p
          className="mb-3 rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-800 dark:text-red-200"
          role="alert"
        >
          {bullet.riskFlag}
        </p>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <div>
          <p className="mb-1 text-xs font-medium uppercase text-foreground/50">
            Original
          </p>
          <p className="text-sm leading-relaxed text-foreground/80">
            {bullet.original}
          </p>
        </div>
        <div>
          <div className="mb-1 flex items-center justify-between gap-2">
            <p className="text-xs font-medium uppercase text-foreground/50">
              Tailored
            </p>
            <button
              type="button"
              className="text-xs font-medium text-foreground/60 hover:text-foreground disabled:opacity-60"
              onClick={handleCopy}
              disabled={!bullet.tailored.trim()}
            >
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
          <p
            className={cn(
              "text-sm leading-relaxed",
              changed ? "font-medium text-foreground" : "text-foreground/80",
            )}
          >
            {bullet.tailored}
          </p>
        </div>
      </div>

      {showConfirm && (
        <label className="mt-4 flex cursor-pointer gap-2 rounded-md border border-foreground/10 bg-background px-3 py-2 text-sm">
          <input
            type="checkbox"
            className="mt-0.5"
            checked={confirmed}
            onChange={(e) => onToggleConfirm?.(bulletId, e.target.checked)}
          />
          <span>
            I have reviewed this bullet and confirm it is truthful and accurate.
          </span>
        </label>
      )}

      {(bullet.changeReason || bullet.keywordsAddressed.length > 0) && (
        <div className="mt-4 border-t border-foreground/10 pt-3">
          <button
            type="button"
            className="text-xs font-medium text-foreground/60 hover:text-foreground"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
          >
            {expanded ? "Hide details" : "Show details"}
          </button>

          {expanded && (
            <div className="mt-3 space-y-3 text-sm text-foreground/75">
              {bullet.changeReason && (
                <div>
                  <p className="text-xs font-medium uppercase text-foreground/50">
                    Why this changed
                  </p>
                  <p>{bullet.changeReason}</p>
                </div>
              )}
              {bullet.keywordsAddressed.length > 0 && (
                <div>
                  <p className="text-xs font-medium uppercase text-foreground/50">
                    Keywords addressed
                  </p>
                  <p>{bullet.keywordsAddressed.join(", ")}</p>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </article>
  );
}

export function SideBySideDiff({
  tailored,
  userConfirmations = {},
  onConfirmationsChange,
  className,
}: SideBySideDiffProps) {
  const handleToggle = (id: string, checked: boolean) => {
    if (!onConfirmationsChange) return;
    onConfirmationsChange({
      ...userConfirmations,
      [id]: checked,
    });
  };

  if (tailored.tailoredExperience.length === 0) {
    return (
      <p className={cn("text-sm text-foreground/60", className)}>
        No tailored experience bullets to compare.
      </p>
    );
  }

  return (
    <section className={cn("space-y-8", className)}>
      <div>
        <h3 className="text-lg font-semibold">Side-by-side review</h3>
        <p className="mt-1 text-sm text-foreground/60">
          Compare original and tailored bullets. Confirm any flagged items
          before exporting.
        </p>
      </div>

      {tailored.tailoredExperience.map((job, jobIndex) => {
        const jobLabel = [job.title, job.company].filter(Boolean).join(" — ");
        return (
          <div key={`${jobLabel}-${jobIndex}`} className="space-y-4">
            {jobLabel && (
              <h4
                className="truncate text-base font-medium"
                title={jobLabel}
              >
                {jobLabel}
              </h4>
            )}
            <div className="space-y-4">
              {job.bullets.map((bullet, bulletIndex) => {
                const id = getBulletId(jobIndex, bulletIndex);
                return (
                  <BulletRow
                    key={id}
                    bullet={bullet}
                    bulletId={id}
                    confirmed={Boolean(userConfirmations[id])}
                    onToggleConfirm={
                      onConfirmationsChange ? handleToggle : undefined
                    }
                  />
                );
              })}
            </div>
          </div>
        );
      })}
    </section>
  );
}
