import { TailorWorkflow } from "@/app/tailor/tailor-workflow";

export const metadata = {
  title: "Tailor resume | Resume Shapeshifter",
  description: "Paste your resume and job description to analyze and tailor",
};

export default function TailorPage() {
  return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      <header className="mb-8 space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">
          Tailor your resume
        </h1>
        <p className="text-foreground/70">
          Paste your resume and job description below (or load samples), then
          analyze and generate tailored bullets powered by Groq.
        </p>
      </header>
      <TailorWorkflow />
    </div>
  );
}
