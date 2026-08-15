import { NextResponse } from "next/server";

import { configuredProvider, renderImage } from "@/lib/image-bridge";
import { RenderImageRequestSchema } from "@/lib/schemas";

export const runtime = "nodejs";
export const maxDuration = 120;

export async function GET() {
  return NextResponse.json({ provider: configuredProvider() });
}

export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Body must be JSON." }, { status: 400 });
  }

  const parsed = RenderImageRequestSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid render request.", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  try {
    const result = await renderImage(parsed.data);
    return NextResponse.json(result, {
      status: result.status === "failed" ? 502 : 200,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "unknown error";
    return NextResponse.json(
      { error: `Image bridge failed: ${message}` },
      { status: 502 },
    );
  }
}
