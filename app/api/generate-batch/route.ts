import { NextResponse } from "next/server";

import { generateBatch } from "@/lib/generator";
import { GenerateBatchRequestSchema } from "@/lib/schemas";
import { getSentimentSnapshot } from "@/lib/sentiment-engine";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// Adaptive thinking on a 6-concept batch can run for a couple of minutes.
export const maxDuration = 300;

export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Body must be JSON." }, { status: 400 });
  }

  const parsed = GenerateBatchRequestSchema.safeParse(payload ?? {});
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request.", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  const input = parsed.data;

  try {
    const snapshot =
      input.snapshot ?? (await getSentimentSnapshot({ offline: input.offline }));
    const result = await generateBatch(snapshot, input);

    return NextResponse.json({
      snapshot,
      batch: result.batch,
      engine: result.engine,
      model: result.model,
      archetypePlan: result.archetypePlan,
      warning: result.warning,
      usage: result.usage,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "unknown error";
    return NextResponse.json(
      { error: `Batch generation failed: ${message}` },
      { status: 500 },
    );
  }
}
