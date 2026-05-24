"use client";

import { cn } from "@/lib/utils";
import type { TailoringRunStatus } from "@/lib/schemas";

const STEPS = [
  { id: "input", label: "Input" },
  { id: "analyze", label: "Analyze" },
  { id: "tailor", label: "Tailor" },
  { id: "review", label: "Review" },
  { id: "export", label: "Export" },
] as const;

function stepIndex(status: TailoringRunStatus | null): number {
  if (!status) return 0;
  switch (status) {
    case "draft":
      return 0;
    case "analyzed":
      return 2;
    case "tailored":
      return 3;
    case "exported":
      return 4;
    default:
      return 0;
  }
}

interface WorkflowStepperProps {
  status: TailoringRunStatus | null;
  className?: string;
}

export function WorkflowStepper({ status, className }: WorkflowStepperProps) {
  const active = stepIndex(status);

  return (
    <ol
      className={cn(
        "flex flex-wrap items-center gap-2 text-xs sm:gap-3 sm:text-sm",
        className,
      )}
      aria-label="Workflow progress"
    >
      {STEPS.map((step, i) => {
        const isComplete = i < active;
        const isCurrent = i === active;
        const isLocked = step.id === "export" && active < 4;

        return (
          <li key={step.id} className="flex items-center gap-2">
            {i > 0 && (
              <span className="text-foreground/25" aria-hidden>
                →
              </span>
            )}
            <span
              className={cn(
                "rounded-full px-2.5 py-1 font-medium",
                isComplete && "bg-foreground/10 text-foreground",
                isCurrent && "bg-foreground text-background",
                !isComplete && !isCurrent && "text-foreground/40",
                isLocked && "opacity-50",
              )}
            >
              {step.label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
