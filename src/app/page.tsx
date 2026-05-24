import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center gap-8 px-6 py-16">
      <div className="space-y-3">
        <h1 className="text-4xl font-semibold tracking-tight">
          Resume Shapeshifter
        </h1>
        <p className="text-lg text-foreground/80">
          Paste a resume and job description, analyze the match, generate
          truthful bullet rewrites, review changes side by side, and export
          comparison PDFs.
        </p>
      </div>

      <Link href="/tailor" className="inline-flex w-fit">
        <Button type="button">Start tailoring</Button>
      </Link>
    </main>
  );
}
