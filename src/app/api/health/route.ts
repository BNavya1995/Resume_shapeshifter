import { jsonSuccess } from "@/lib/api-handler";
import { HealthResponseSchema } from "@/lib/schemas";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const includeLlm = searchParams.get("check") === "llm";

  const body = HealthResponseSchema.parse({
    ok: true,
    ...(includeLlm
      ? { llmConfigured: Boolean(process.env.GROQ_API_KEY?.trim()) }
      : {}),
  });

  return jsonSuccess(body);
}

export async function HEAD() {
  return new Response(null, { status: 200 });
}
