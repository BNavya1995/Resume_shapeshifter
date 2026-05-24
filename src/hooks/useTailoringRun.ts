"use client";

import { useCallback, useEffect, useState } from "react";

import { INPUT_DRAFT_KEY, STORAGE_KEY, STORAGE_VERSION } from "@/lib/constants";
import { TailoringRunSchema, type TailoringRun } from "@/lib/schemas";

interface StoredRun {
  version: number;
  run: TailoringRun;
  analyzedInputFingerprint?: string;
}

function parseStored(raw: string | null): StoredRun | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as StoredRun;
    if (data.version !== STORAGE_VERSION) return null;
    const run = TailoringRunSchema.parse(data.run);
    return { ...data, run };
  } catch {
    return null;
  }
}

export function fingerprintInputs(resume: string, jd: string): string {
  return `${resume.length}:${jd.length}:${resume.slice(0, 64)}:${jd.slice(0, 64)}`;
}

export function useTailoringRun() {
  const [run, setRunState] = useState<TailoringRun | null>(null);
  const [analyzedInputFingerprint, setAnalyzedInputFingerprint] = useState<
    string | undefined
  >();
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    // Fallback: never block the UI if sessionStorage is slow or unavailable.
    const fallbackTimer = window.setTimeout(() => {
      setHydrated(true);
    }, 300);

    try {
      const stored = parseStored(sessionStorage.getItem(STORAGE_KEY));
      if (stored) {
        setRunState(stored.run);
        setAnalyzedInputFingerprint(stored.analyzedInputFingerprint);
      }
    } catch {
      try {
        sessionStorage.removeItem(STORAGE_KEY);
      } catch {
        // ignore
      }
    } finally {
      window.clearTimeout(fallbackTimer);
      setHydrated(true);
    }

    return () => window.clearTimeout(fallbackTimer);
  }, []);

  const persist = useCallback(
    (next: TailoringRun, fingerprint?: string) => {
      const payload: StoredRun = {
        version: STORAGE_VERSION,
        run: next,
        analyzedInputFingerprint: fingerprint,
      };
      try {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      } catch {
        // P1-SS-01 / P1-SS-02: quota or private mode — keep in memory only
      }
      setRunState(next);
      if (fingerprint !== undefined) {
        setAnalyzedInputFingerprint(fingerprint);
      }
    },
    [],
  );

  const clearRun = useCallback(() => {
    sessionStorage.removeItem(STORAGE_KEY);
    setRunState(null);
    setAnalyzedInputFingerprint(undefined);
  }, []);

  return {
    run,
    hydrated,
    analyzedInputFingerprint,
    setRun: persist,
    clearRun,
  };
}

export function loadInputDraft(): { resume: string; jd: string } | null {
  try {
    const raw = sessionStorage.getItem(INPUT_DRAFT_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as { resume?: string; jd?: string };
    return {
      resume: data.resume ?? "",
      jd: data.jd ?? "",
    };
  } catch {
    return null;
  }
}

export function saveInputDraft(resume: string, jd: string) {
  try {
    sessionStorage.setItem(
      INPUT_DRAFT_KEY,
      JSON.stringify({ resume, jd, savedAt: Date.now() }),
    );
  } catch {
    // ignore
  }
}
