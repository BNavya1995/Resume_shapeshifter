"use client";

import { Textarea } from "@/components/ui/textarea";
import { MAX_JD_CHARS, MIN_JD_CHARS } from "@/lib/constants";
import { cn } from "@/lib/utils";

interface JDInputProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  className?: string;
}

export function JDInput({ value, onChange, disabled, className }: JDInputProps) {
  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex items-center justify-between">
        <label htmlFor="jd-input" className="text-sm font-medium">
          Job description
        </label>
        <span
          className={cn(
            "text-xs",
            value.length >= MIN_JD_CHARS
              ? "text-foreground/50"
              : "text-amber-700 dark:text-amber-400",
          )}
        >
          {value.length.toLocaleString()} / {MAX_JD_CHARS.toLocaleString()} (min{" "}
          {MIN_JD_CHARS})
        </span>
      </div>
      <Textarea
        id="jd-input"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        maxLength={MAX_JD_CHARS}
        placeholder="Paste the full job listing here…"
        className="min-h-[220px] text-sm leading-relaxed"
      />
    </div>
  );
}
