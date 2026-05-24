"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect } from "react";

import { GapAnalysisPanel } from "@/components/GapAnalysisPanel";
import { PDFExportButton } from "@/components/PDFExportButton";
import { RiskReviewBanner } from "@/components/RiskReviewBanner";
import { ScoreCard } from "@/components/ScoreCard";
import { SideBySideDiff } from "@/components/SideBySideDiff";
import { WorkflowStepper } from "@/components/WorkflowStepper";
import { AlertBanner } from "@/components/AlertBanner";
import { saveConfirmations } from "@/lib/client-api";
import { useTailoringRun } from "@/hooks/useTailoringRun";

export function ReviewClient() {
  const router = useRouter();
  const { run, hydrated, setRun } = useTailoringRun();

  useEffect(() => {
    if (!hydrated) return;
    if (!run?.tailored) {
      router.replace("/tailor");
    }
  }, [hydrated, run, router]);

  const handleConfirmationsChange = useCallback(
    async (confirmations: Record<string, boolean>) => {
      if (!run) return;
      const next = { ...run, userConfirmations: confirmations };
      setRun(next);
      try {
        await saveConfirmations(run.id, confirmations, next);
      } catch {
        // sessionStorage remains source of truth if server run expired
      }
    },
    [run, setRun],
  );

  if (!hydrated) {
    return (
      <p className="text-sm text-foreground/60">Loading review…</p>
    );
  }

  if (!run?.tailored) {
    return (
      <AlertBanner variant="info">
        No tailored resume found.{" "}
        <Link href="/tailor" className="underline">
          Start from the tailor page
        </Link>
        .
      </AlertBanner>
    );
  }

  const headerTitle =
    run.jdSource.jobTitle && run.jdSource.company
      ? `${run.jdSource.jobTitle} @ ${run.jdSource.company}`
      : run.jdSource.jobTitle || "Target role";

  return (
    <div className="space-y-8">
      <WorkflowStepper status={run.status} />

      <div className="sticky top-0 z-10 -mx-6 border-b border-foreground/10 bg-background/95 px-6 py-4 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-wide text-foreground/50">
              Review
            </p>
            <h2 className="text-xl font-semibold">{headerTitle}</h2>
          </div>
          <Link
            href="/tailor"
            className="text-sm font-medium text-foreground/70 hover:text-foreground"
          >
            ← Edit inputs
          </Link>
        </div>
      </div>

      <RiskReviewBanner
        tailored={run.tailored}
        userConfirmations={run.userConfirmations}
      />

      <ScoreCard matchBefore={run.matchBefore} matchAfter={run.matchAfter} />

      {run.tailored.tailoredSummary && (
        <section className="rounded-lg border border-foreground/10 p-5">
          <h3 className="mb-2 text-sm font-medium uppercase text-foreground/50">
            Tailored summary
          </h3>
          <p className="text-sm leading-relaxed">{run.tailored.tailoredSummary}</p>
        </section>
      )}

      <SideBySideDiff
        tailored={run.tailored}
        userConfirmations={run.userConfirmations}
        onConfirmationsChange={handleConfirmationsChange}
      />

      <GapAnalysisPanel analysis={run.gaps} />

      <section className="border-t border-foreground/10 pt-8">
        <h3 className="mb-3 text-lg font-semibold">Export</h3>
        <PDFExportButton
          runId={run.id}
          run={run}
          disabled={run.status !== "tailored" && run.status !== "exported"}
          onExported={setRun}
        />
      </section>
    </div>
  );
}
