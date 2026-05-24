"use client";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { MatchScore } from "@/lib/schemas";
import { cn } from "@/lib/utils";

interface ScoreCardProps {
  matchBefore?: MatchScore;
  matchAfter?: MatchScore;
  mockLabel?: boolean;
  className?: string;
}

function ScoreRow({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex justify-between text-sm">
      <span className="text-foreground/65">{label}</span>
      <span className="font-medium tabular-nums">{Math.round(value)}</span>
    </div>
  );
}

export function ScoreCard({
  matchBefore,
  matchAfter,
  mockLabel = false,
  className,
}: ScoreCardProps) {
  if (!matchBefore && !matchAfter) return null;

  const primary = matchAfter ?? matchBefore!;
  const delta =
    matchBefore && matchAfter
      ? Math.round(matchAfter.overallScore - matchBefore.overallScore)
      : null;

  return (
    <Card className={cn(className)}>
      <CardHeader>
        <div className="flex flex-wrap items-center gap-2">
          <CardTitle>Match score</CardTitle>
          {mockLabel && (
            <Badge variant="muted">Sample data — mock</Badge>
          )}
        </div>
        <CardDescription>
          {matchAfter
            ? "Scores before and after tailoring. Sub-scores are indicative, not an ATS guarantee."
            : "Initial resume-to-JD alignment. Sub-scores are indicative, not an ATS guarantee."}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-end gap-4">
          {matchBefore && (
            <div>
              <p className="text-xs text-foreground/50">Before</p>
              <p className="text-3xl font-semibold tabular-nums">
                {Math.round(matchBefore.overallScore)}
              </p>
            </div>
          )}
          {matchAfter && (
            <div>
              <p className="text-xs text-foreground/50">After</p>
              <p className="text-3xl font-semibold tabular-nums">
                {Math.round(matchAfter.overallScore)}
              </p>
            </div>
          )}
          {delta !== null && (
            <Badge variant={delta >= 0 ? "success" : "warning"}>
              {delta >= 0 ? "+" : ""}
              {delta} pts
            </Badge>
          )}
        </div>

        <div className="space-y-2 border-t border-foreground/10 pt-4">
          <ScoreRow label="Skill coverage" value={primary.skillCoverageScore} />
          <ScoreRow
            label="Responsibility alignment"
            value={primary.responsibilityAlignmentScore}
          />
          <ScoreRow label="Keyword alignment" value={primary.keywordScore} />
          <ScoreRow label="Seniority alignment" value={primary.seniorityScore} />
        </div>

        <p className="max-h-32 overflow-y-auto text-sm text-foreground/80">
          {primary.explanation || "No explanation available."}
        </p>

        {primary.criticalMissingRequirements.length > 0 ? (
          <div>
            <p className="mb-2 text-xs font-medium uppercase tracking-wide text-foreground/50">
              Critical gaps
            </p>
            <ul className="flex flex-wrap gap-2">
              {primary.criticalMissingRequirements.map((item) => (
                <li key={item}>
                  <Badge variant="danger">{item}</Badge>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="text-sm text-foreground/50">No critical gaps flagged.</p>
        )}
      </CardContent>
    </Card>
  );
}
