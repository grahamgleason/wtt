import { NextResponse } from "next/server";

import { exportBatch } from "@/lib/exporters";
import { ExportRequestSchema } from "@/lib/schemas";

export const runtime = "nodejs";

export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Body must be JSON." }, { status: 400 });
  }

  const parsed = ExportRequestSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid export request.", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  const { body, contentType, filename } = exportBatch(
    parsed.data.batch,
    parsed.data.format,
  );

  return new NextResponse(body, {
    headers: {
      "content-type": contentType,
      "content-disposition": `attachment; filename="${filename}"`,
      "cache-control": "no-store",
    },
  });
}
