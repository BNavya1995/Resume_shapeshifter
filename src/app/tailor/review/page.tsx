import { ReviewClient } from "@/app/tailor/review/review-client";

export const metadata = {
  title: "Review tailored resume | Resume Shapeshifter",
};

export default function ReviewPage() {
  return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      <header className="mb-8">
        <h1 className="text-3xl font-semibold tracking-tight">
          Side-by-side review
        </h1>
      </header>
      <ReviewClient />
    </div>
  );
}
