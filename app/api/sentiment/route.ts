import { NextResponse } from "next/server";

import { getSentimentSnapshot } from "@/lib/sentiment-engine";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const offline = url.searchParams.get("offline") === "1";
  const seed = url.searchParams.get("seed") ?? undefined;

  try {
    const snapshot = await getSentimentSnapshot({ offline, seed });
    return NextResponse.json(snapshot);
  } catch (error) {
    const message = error instanceof Error ? error.message : "unknown error";
    return NextResponse.json(
      { error: `Sentiment ingestion failed: ${message}` },
      { status: 502 },
    );
  }
}
