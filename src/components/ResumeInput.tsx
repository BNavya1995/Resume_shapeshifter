"use client";

import { useRef, useState } from "react";

import { AlertBanner } from "@/components/AlertBanner";
import { Textarea } from "@/components/ui/textarea";
import { MAX_RESUME_CHARS, MIN_RESUME_CHARS } from "@/lib/constants";
import { parseResumeDocument, ClientApiError } from "@/lib/client-api";
import { cn } from "@/lib/utils";

const FILE_UPLOAD_ENABLED =
  process.env.NEXT_PUBLIC_ENABLE_FILE_UPLOAD === "true";

interface ResumeInputProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  className?: string;
}

export function ResumeInput({
  value,
  onChange,
  disabled,
  className,
}: ResumeInputProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [parseWarning, setParseWarning] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const handleFile = async (file: File | null) => {
    if (!file || disabled) return;

    setIsUploading(true);
    setUploadError(null);
    setParseWarning(null);

    try {
      const result = await parseResumeDocument(file);
      onChange(result.text);
      if (result.parseQuality === "low") {
        setParseWarning(
          result.parseQualityReason ??
            "Extracted text may be incomplete. Review and edit before analyzing.",
        );
      }
    } catch (err) {
      if (err instanceof ClientApiError) {
        setUploadError(err.message);
      } else {
        setUploadError("Could not parse file. Try pasting plain text.");
      }
    } finally {
      setIsUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex items-center justify-between">
        <label htmlFor="resume-input" className="text-sm font-medium">
          Resume
        </label>
        <span
          className={cn(
            "text-xs",
            value.length >= MIN_RESUME_CHARS
              ? "text-foreground/50"
              : "text-amber-700 dark:text-amber-400",
          )}
        >
          {value.length.toLocaleString()} / {MAX_RESUME_CHARS.toLocaleString()}{" "}
          (min {MIN_RESUME_CHARS})
        </span>
      </div>

      {FILE_UPLOAD_ENABLED && (
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileRef}
            type="file"
            accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            className="hidden"
            disabled={disabled || isUploading}
            onChange={(e) => handleFile(e.target.files?.[0] ?? null)}
          />
          <button
            type="button"
            className="text-xs font-medium text-foreground/70 underline-offset-2 hover:underline disabled:opacity-50"
            disabled={disabled || isUploading}
            onClick={() => fileRef.current?.click()}
          >
            {isUploading ? "Parsing file…" : "Upload PDF or DOCX"}
          </button>
        </div>
      )}

      {uploadError && <AlertBanner variant="error">{uploadError}</AlertBanner>}
      {parseWarning && <AlertBanner variant="warning">{parseWarning}</AlertBanner>}

      <Textarea
        id="resume-input"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        maxLength={MAX_RESUME_CHARS}
        placeholder="Paste your resume text here…"
        className="min-h-[220px] font-mono text-xs leading-relaxed"
      />
      <p className="text-xs text-foreground/50">
        {FILE_UPLOAD_ENABLED
          ? "Paste text or upload PDF/DOCX (max 5MB)."
          : "Paste plain text for now. Enable NEXT_PUBLIC_ENABLE_FILE_UPLOAD for PDF/DOCX."}
      </p>
    </div>
  );
}
