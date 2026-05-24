"use client";

import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface AlertBannerProps {
  variant?: "info" | "warning" | "error";
  children: ReactNode;
  className?: string;
}

const variants = {
  info: "border-blue-500/30 bg-blue-500/10 text-blue-900 dark:text-blue-100",
  warning:
    "border-amber-500/30 bg-amber-500/10 text-amber-900 dark:text-amber-100",
  error: "border-red-500/30 bg-red-500/10 text-red-900 dark:text-red-100",
};

export function AlertBanner({
  variant = "info",
  children,
  className,
}: AlertBannerProps) {
  return (
    <div
      role="alert"
      className={cn(
        "rounded-md border px-4 py-3 text-sm",
        variants[variant],
        className,
      )}
    >
      {children}
    </div>
  );
}
