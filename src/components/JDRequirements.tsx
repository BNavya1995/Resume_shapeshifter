"use client";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { JobDescriptionProfile } from "@/lib/schemas";
import { cn } from "@/lib/utils";

interface JDRequirementsProps {
  jd: JobDescriptionProfile;
  className?: string;
}

function ChipList({ items }: { items: string[] }) {
  if (items.length === 0) {
    return <span className="text-sm text-foreground/50">—</span>;
  }
  return (
    <ul className="flex flex-wrap gap-2">
      {items.map((item, i) => (
        <li key={`${item}-${i}`}>
          <Badge variant="default">{item}</Badge>
        </li>
      ))}
    </ul>
  );
}

export function JDRequirements({ jd, className }: JDRequirementsProps) {
  const title =
    jd.jobTitle && jd.company
      ? `${jd.jobTitle} @ ${jd.company}`
      : jd.jobTitle || jd.company || "Job listing";

  return (
    <Card className={cn(className)}>
      <CardHeader>
        <CardTitle className="truncate" title={title}>
          {title}
        </CardTitle>
        <CardDescription>
          Extracted requirements (mock). Seniority:{" "}
          {jd.seniorityLevel || "not specified"}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <section>
          <h4 className="mb-2 text-xs font-medium uppercase tracking-wide text-foreground/50">
            Required skills
          </h4>
          <ChipList items={jd.requiredSkills} />
        </section>
        <section>
          <h4 className="mb-2 text-xs font-medium uppercase tracking-wide text-foreground/50">
            Preferred skills
          </h4>
          <ChipList items={jd.preferredSkills} />
        </section>
        <section>
          <h4 className="mb-2 text-xs font-medium uppercase tracking-wide text-foreground/50">
            Responsibilities
          </h4>
          {jd.responsibilities.length === 0 ? (
            <p className="text-sm text-foreground/50">—</p>
          ) : (
            <ul className="list-inside list-disc space-y-1 text-sm text-foreground/85">
              {jd.responsibilities.map((r, i) => (
                <li key={`${r}-${i}`}>{r}</li>
              ))}
            </ul>
          )}
        </section>
        <section>
          <h4 className="mb-2 text-xs font-medium uppercase tracking-wide text-foreground/50">
            Tools & keywords
          </h4>
          <ChipList items={[...jd.tools, ...jd.keywords]} />
        </section>
      </CardContent>
    </Card>
  );
}
