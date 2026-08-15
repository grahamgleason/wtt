"use client";

import * as React from "react";
import { AlertTriangle, Cpu, Sunrise } from "lucide-react";

import { ControlDeck, type BatchControls } from "@/components/control-deck";
import { ExportBar } from "@/components/export-bar";
import { PostCard } from "@/components/post-card";
import { SentimentPanel } from "@/components/sentiment-panel";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { BatchOutput, SentimentSnapshot } from "@/lib/schemas";

interface GenerateResponse {
  snapshot: SentimentSnapshot;
  batch: BatchOutput;
  engine: "claude" | "offline";
  model: string | null;
  archetypePlan: string[];
  warning?: string;
  usage?: {
    inputTokens: number;
    outputTokens: number;
    cacheReadInputTokens: number;
    cacheCreationInputTokens: number;
  };
}

export function PulseGMApp({ hasApiKey }: { hasApiKey: boolean }) {
  const [snapshot, setSnapshot] = React.useState<SentimentSnapshot | null>(null);
  const [snapshotLoading, setSnapshotLoading] = React.useState(true);
  const [result, setResult] = React.useState<GenerateResponse | null>(null);
  const [generating, setGenerating] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [ledger, setLedger] = React.useState<string[]>([]);

  const [controls, setControls] = React.useState<BatchControls>({
    count: 6,
    archetypes: [],
    steer: "",
    aspectRatio: "16:9",
    offline: !hasApiKey,
    avoidRepeats: true,
  });

  const loadSnapshot = React.useCallback(async () => {
    setSnapshotLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/sentiment", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? `HTTP ${res.status}`);
      setSnapshot(json as SentimentSnapshot);
    } catch (err) {
      setError(err instanceof Error ? err.message : "sentiment fetch failed");
    } finally {
      setSnapshotLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadSnapshot();
  }, [loadSnapshot]);

  const generate = React.useCallback(async () => {
    setGenerating(true);
    setError(null);
    try {
      const res = await fetch("/api/generate-batch", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          count: controls.count,
          archetypes: controls.archetypes,
          steer: controls.steer,
          aspectRatio: controls.aspectRatio,
          offline: controls.offline || !hasApiKey,
          collisionLedger: controls.avoidRepeats ? ledger : [],
          snapshot: snapshot ?? undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? `HTTP ${res.status}`);

      const payload = json as GenerateResponse;
      setResult(payload);
      setSnapshot(payload.snapshot);
      // Everything generated this session feeds the next batch's collision ledger.
      setLedger((prev) => [
        ...new Set([...prev, ...payload.batch.posts.map((p) => p.title)]),
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "generation failed");
    } finally {
      setGenerating(false);
    }
  }, [controls, hasApiKey, ledger, snapshot]);

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2.5 text-3xl font-semibold tracking-tight">
            <Sunrise className="size-7 text-[var(--crab)]" />
            PulseGM
          </h1>
          <p className="text-muted-foreground mt-1.5 max-w-2xl text-sm">
            Live crypto sentiment, TradingView-style market temperature and CT meta,
            synthesized into batch-generated GM visual concepts and posts.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="gap-1.5 font-mono">
            <Cpu className="size-3" />
            {result?.engine === "claude"
              ? (result.model ?? "claude")
              : hasApiKey
                ? "claude-opus-5 ready"
                : "local composer"}
          </Badge>
          {result?.usage ? (
            <Badge variant="secondary" className="font-mono text-[10px]">
              {result.usage.inputTokens.toLocaleString()} in ·{" "}
              {result.usage.outputTokens.toLocaleString()} out ·{" "}
              {result.usage.cacheReadInputTokens.toLocaleString()} cached
            </Badge>
          ) : null}
        </div>
      </header>

      {error ? (
        <div className="border-destructive/40 bg-destructive/10 mb-6 flex items-start gap-2 rounded-lg border p-3 text-sm">
          <AlertTriangle className="text-destructive mt-0.5 size-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      {result?.warning ? (
        <div className="border-[var(--crab)]/40 bg-[var(--crab)]/10 mb-6 flex items-start gap-2 rounded-lg border p-3 text-sm">
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-[var(--crab)]" />
          <span>{result.warning}</span>
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
        <div className="space-y-6 lg:sticky lg:top-8 lg:self-start">
          <SentimentPanel
            snapshot={snapshot}
            loading={snapshotLoading}
            onRefresh={loadSnapshot}
          />
          <ControlDeck
            controls={controls}
            onChange={setControls}
            onGenerate={generate}
            generating={generating}
            regime={snapshot?.marketTemperature.marketRegime ?? null}
            hasApiKey={hasApiKey}
            ledgerSize={ledger.length}
          />
        </div>

        <div className="space-y-6">
          {generating && !result ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {Array.from({ length: controls.count }).map((_, i) => (
                <Skeleton key={i} className="h-64 w-full" />
              ))}
            </div>
          ) : null}

          {result ? (
            <>
              <Card>
                <CardHeader className="gap-2">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <CardTitle>Batch context</CardTitle>
                      <CardDescription>
                        {result.batch.posts.length} concept
                        {result.batch.posts.length === 1 ? "" : "s"} ·{" "}
                        {result.batch.marketContext.marketRegime} ·{" "}
                        {result.batch.marketContext.dominantEmotion}
                      </CardDescription>
                    </div>
                    <Badge variant="secondary" className="font-mono">
                      sentiment {result.batch.marketContext.sentimentScore}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-sm leading-relaxed">
                    {result.batch.marketContext.primaryNarrative}
                  </p>
                  <ExportBar batch={result.batch} />
                </CardContent>
              </Card>

              <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-2">
                {result.batch.posts.map((post) => (
                  <PostCard
                    key={post.id}
                    post={post}
                    aspectRatio={controls.aspectRatio}
                  />
                ))}
              </div>
            </>
          ) : !generating ? (
            <Card className="border-dashed">
              <CardContent className="flex min-h-64 flex-col items-center justify-center gap-3 text-center">
                <Sunrise className="text-muted-foreground size-10" />
                <div>
                  <p className="font-medium">No batch yet</p>
                  <p className="text-muted-foreground mt-1 max-w-sm text-sm">
                    The climate panel is already reading the tape. Set your batch
                    size, pick archetypes, and generate the morning&apos;s concepts.
                  </p>
                </div>
              </CardContent>
            </Card>
          ) : null}
        </div>
      </div>
    </main>
  );
}
