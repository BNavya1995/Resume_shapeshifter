"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { AlertBanner } from "@/components/AlertBanner";
import { GapAnalysisPanel } from "@/components/GapAnalysisPanel";
import { JDInput } from "@/components/JDInput";
import { JDRequirements } from "@/components/JDRequirements";
import { PDFExportButton } from "@/components/PDFExportButton";
import { ResumeInput } from "@/components/ResumeInput";
import { ScoreCard } from "@/components/ScoreCard";
import { WorkflowStepper } from "@/components/WorkflowStepper";
import { Button } from "@/components/ui/button";
import { analyzeResume, tailorResume, ClientApiError } from "@/lib/client-api";
import {
  MIN_JD_CHARS,
  MIN_RESUME_CHARS,
} from "@/lib/constants";
import { SAMPLE_JD_TEXT, SAMPLE_RESUME_TEXT } from "@/lib/sample-content";
import {
  fingerprintInputs,
  loadInputDraft,
  saveInputDraft,
  useTailoringRun,
} from "@/hooks/useTailoringRun";

function normalize(text: string) {
  return text.replace(/\r\n/g, "\n").trim();
}

export function TailorWorkflow() {
  const router = useRouter();
  const { run, hydrated, analyzedInputFingerprint, setRun } = useTailoringRun();

  const [resume, setResume] = useState("");
  const [jd, setJd] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isTailoring, setIsTailoring] = useState(false);
  const [llmConfigured, setLlmConfigured] = useState<boolean | null>(null);

  const analyzeAbortRef = useRef<AbortController | null>(null);
  const tailorAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!hydrated) return;
    const draft = loadInputDraft();
    if (draft) {
      setResume(draft.resume);
      setJd(draft.jd);
    }
  }, [hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    fetch("/api/health?check=llm")
      .then((r) => r.json())
      .then((data: { llmConfigured?: boolean }) => {
        setLlmConfigured(data.llmConfigured === true);
      })
      .catch(() => setLlmConfigured(null));
  }, [hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    saveInputDraft(resume, jd);
  }, [resume, jd, hydrated]);

  const normalizedResume = normalize(resume);
  const normalizedJd = normalize(jd);

  const canAnalyze =
    normalizedResume.length >= MIN_RESUME_CHARS &&
    normalizedJd.length >= MIN_JD_CHARS &&
    !isAnalyzing;

  const inputsChanged =
    run &&
    analyzedInputFingerprint &&
    fingerprintInputs(normalize(resume), normalize(jd)) !==
      analyzedInputFingerprint;

  const canTailor =
    run?.status === "analyzed" && !isTailoring && !inputsChanged;

  const loadSamples = useCallback(() => {
    if (
      (resume.trim() || jd.trim()) &&
      !window.confirm("Load sample data? This will replace your current text.")
    ) {
      return;
    }
    setResume(SAMPLE_RESUME_TEXT);
    setJd(SAMPLE_JD_TEXT);
    setError(null);
  }, [resume, jd]);

  const handleAnalyze = async () => {
    if (!canAnalyze) return;

    if (
      run?.status === "tailored" &&
      !window.confirm(
        "Re-analyze will reset your tailored results. Continue?",
      )
    ) {
      return;
    }

    analyzeAbortRef.current?.abort();
    const controller = new AbortController();
    analyzeAbortRef.current = controller;

    setIsAnalyzing(true);
    setError(null);

    try {
      const next = await analyzeResume(
        {
          resume: { type: "text", content: normalizedResume },
          jobDescription: { type: "text", content: normalizedJd },
          runId: run?.id,
        },
        controller.signal,
      );
      setRun(
        next,
        fingerprintInputs(normalizedResume, normalizedJd),
      );
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      if (err instanceof ClientApiError) {
        setError(err.message);
      } else if (err instanceof TypeError) {
        setError("Network error. Check your connection and try again.");
      } else {
        setError("Something went wrong. Please try again.");
      }
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleTailor = async () => {
    if (!run || !canTailor) return;

    tailorAbortRef.current?.abort();
    const controller = new AbortController();
    tailorAbortRef.current = controller;

    setIsTailoring(true);
    setError(null);

    try {
      const next = await tailorResume(
        { runId: run.id, run },
        controller.signal,
      );
      setRun(next, analyzedInputFingerprint);
      router.push("/tailor/review");
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      if (err instanceof ClientApiError) {
        setError(err.message);
      } else if (err instanceof TypeError) {
        setError("Network error. Check your connection and try again.");
      } else {
        setError("Something went wrong. Please try again.");
      }
    } finally {
      setIsTailoring(false);
    }
  };

  if (!hydrated) {
    return (
      <p className="text-sm text-foreground/60">Loading your session…</p>
    );
  }

  return (
    <div className="space-y-8">
      <WorkflowStepper status={run?.status ?? null} />

      {error && <AlertBanner variant="error">{error}</AlertBanner>}

      {llmConfigured === false && (
        <AlertBanner variant="warning">
          AI features are not available right now. Please try again later.
        </AlertBanner>
      )}

      {!canAnalyze &&
        !isAnalyzing &&
        (normalizedResume.length > 0 || normalizedJd.length > 0) && (
          <AlertBanner variant="info">
            Resume needs at least {MIN_RESUME_CHARS} characters and the job
            description at least {MIN_JD_CHARS}. Use{" "}
            <strong>Load sample resume &amp; JD</strong> to try quickly.
          </AlertBanner>
        )}

      {inputsChanged && (
        <AlertBanner variant="warning">
          Inputs changed since the last analysis. Run Analyze again to refresh
          scores and gaps.
        </AlertBanner>
      )}

      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" size="sm" onClick={loadSamples}>
          Load sample resume & JD
        </Button>
        <Link
          href="/"
          className="inline-flex h-8 items-center rounded-md px-3 text-xs font-medium hover:bg-foreground/5"
        >
          ← Home
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <ResumeInput
          value={resume}
          onChange={setResume}
          disabled={isAnalyzing || isTailoring}
        />
        <JDInput
          value={jd}
          onChange={setJd}
          disabled={isAnalyzing || isTailoring}
        />
      </div>

      <div className="flex flex-wrap gap-3">
        <Button
          type="button"
          onClick={handleAnalyze}
          disabled={!canAnalyze}
          title={
            !canAnalyze && !isAnalyzing
              ? `Resume needs ${MIN_RESUME_CHARS}+ chars and JD needs ${MIN_JD_CHARS}+ chars`
              : undefined
          }
        >
          {isAnalyzing ? "Analyzing…" : "Analyze match"}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={handleTailor}
          disabled={!canTailor}
        >
          {isTailoring ? "Generating…" : "Generate tailored resume"}
        </Button>
        {run?.status === "tailored" && (
          <Link
            href="/tailor/review"
            className="inline-flex h-10 items-center rounded-md px-4 text-sm font-medium hover:bg-foreground/5"
          >
            View review →
          </Link>
        )}
      </div>

      {run && (run.status === "analyzed" || run.status === "tailored") && (
        <div className="grid gap-6 lg:grid-cols-2">
          <ScoreCard matchBefore={run.matchBefore} matchAfter={run.matchAfter} />
          <JDRequirements jd={run.jdSource} />
          <GapAnalysisPanel
            analysis={run.gaps}
            className="lg:col-span-2"
          />
        </div>
      )}

      <section className="border-t border-foreground/10 pt-8">
        <h2 className="mb-3 text-lg font-semibold">Export</h2>
        {run?.tailored &&
        (run.status === "tailored" || run.status === "exported") ? (
          <PDFExportButton runId={run.id} run={run} onExported={setRun} />
        ) : (
          <p className="text-xs text-foreground/50">
            Generate a tailored resume to enable PDF export.
          </p>
        )}
      </section>
    </div>
  );
}
