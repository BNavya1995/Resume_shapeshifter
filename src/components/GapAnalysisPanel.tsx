"use client";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { GapAnalysis, ImportanceLevel } from "@/lib/schemas";
import { cn } from "@/lib/utils";

interface GapAnalysisPanelProps {
  analysis?: GapAnalysis;
  className?: string;
}

function importanceVariant(
  importance: ImportanceLevel,
): "danger" | "warning" | "muted" {
  switch (importance) {
    case "high":
      return "danger";
    case "medium":
      return "warning";
    default:
      return "muted";
  }
}

export function GapAnalysisPanel({ analysis, className }: GapAnalysisPanelProps) {
  const gaps = analysis?.gaps ?? [];

  return (
    <Card className={cn(className)}>
      <CardHeader>
        <CardTitle>Gap analysis</CardTitle>
        <CardDescription>
          Requirements weak or missing from your resume compared to the job
          description.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {gaps.length === 0 ? (
          <p className="text-sm text-foreground/70">
            No major gaps identified for this analysis.
          </p>
        ) : (
          <ul className="max-h-80 space-y-4 overflow-y-auto pr-1">
            {gaps.map((gap, i) => (
              <li
                key={`${gap.name}-${i}`}
                className="rounded-md border border-foreground/10 p-3"
              >
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <span className="font-medium">{gap.name}</span>
                  <Badge variant={importanceVariant(gap.importance)}>
                    {gap.importance}
                  </Badge>
                </div>
                <dl className="space-y-1 text-xs text-foreground/70">
                  <div>
                    <dt className="font-medium text-foreground/50">JD evidence</dt>
                    <dd>{gap.jdEvidence || "—"}</dd>
                  </div>
                  <div>
                    <dt className="font-medium text-foreground/50">Resume</dt>
                    <dd>{gap.resumeEvidence || "—"}</dd>
                  </div>
                  <div>
                    <dt className="font-medium text-foreground/50">Suggested action</dt>
                    <dd>{gap.suggestedAction || "—"}</dd>
                  </div>
                </dl>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
