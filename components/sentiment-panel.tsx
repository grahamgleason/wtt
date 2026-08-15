"use client";

import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Minus,
  RefreshCw,
  Satellite,
  Signal,
} from "lucide-react";

import { MarketGauge } from "@/components/market-gauge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import type { MarketRegime, SentimentSnapshot } from "@/lib/schemas";
import { cn } from "@/lib/utils";

const REGIME_STYLES: Record<MarketRegime, string> = {
  "Ultra-Bullish": "bg-[var(--bull)]/15 text-[var(--bull)] border-[var(--bull)]/40",
  "Cautious Bull": "bg-[var(--bull)]/10 text-[var(--bull)] border-[var(--bull)]/30",
  "Crab/Consolidation": "bg-[var(--crab)]/15 text-[var(--crab)] border-[var(--crab)]/40",
  "Bear Relief": "bg-[var(--bear)]/10 text-[var(--bear)] border-[var(--bear)]/30",
  Capitulation: "bg-[var(--bear)]/20 text-[var(--bear)] border-[var(--bear)]/50",
};

function Delta({ label, value }: { label: string; value: number | null }) {
  if (value === null) {
    return (
      <div className="flex flex-col gap-0.5">
        <span className="text-muted-foreground text-[11px] tracking-wide uppercase">
          {label}
        </span>
        <span className="text-muted-foreground font-mono text-sm">n/a</span>
      </div>
    );
  }

  const positive = value > 0.05;
  const negative = value < -0.05;
  const Icon = positive ? ArrowUpRight : negative ? ArrowDownRight : Minus;

  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-muted-foreground text-[11px] tracking-wide uppercase">
        {label}
      </span>
      <span
        className={cn(
          "flex items-center gap-1 font-mono text-sm tabular-nums",
          positive && "text-[var(--bull)]",
          negative && "text-[var(--bear)]",
        )}
      >
        <Icon className="size-3.5" />
        {value >= 0 ? "+" : ""}
        {value.toFixed(2)}%
      </span>
    </div>
  );
}

export function SentimentPanel({
  snapshot,
  loading,
  onRefresh,
}: {
  snapshot: SentimentSnapshot | null;
  loading: boolean;
  onRefresh: () => void;
}) {
  if (!snapshot) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Market climate</CardTitle>
          <CardDescription>Reading the tape…</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
        </CardContent>
      </Card>
    );
  }

  const { marketTemperature: mt, fearGreed: fg, ctMeta } = snapshot;
  const liveFeeds =
    (snapshot.sources.fearGreed === "live" ? 1 : 0) +
    (snapshot.sources.marketTemperature === "live" ? 1 : 0);

  return (
    <Card className="overflow-hidden">
      <CardHeader className="flex-row items-start justify-between gap-4">
        <div className="space-y-1.5">
          <CardTitle className="flex items-center gap-2">
            <Activity className="size-4 text-[var(--bull)]" />
            Market climate
          </CardTitle>
          <CardDescription>
            Captured {new Date(snapshot.capturedAt).toLocaleString()}
          </CardDescription>
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={onRefresh}
          disabled={loading}
          aria-label="Refresh sentiment"
        >
          <RefreshCw className={cn("size-4", loading && "animate-spin")} />
        </Button>
      </CardHeader>

      <CardContent className="space-y-5">
        <MarketGauge
          value={fg.value}
          tone={fg.emotionalTone}
          classification={fg.classification}
        />

        <div className="flex flex-wrap items-center gap-2">
          <Badge
            variant="outline"
            className={cn("border", REGIME_STYLES[mt.marketRegime])}
          >
            {mt.marketRegime}
          </Badge>
          <Badge variant="secondary">{mt.regime} tape</Badge>
          <Badge
            variant="outline"
            className="text-muted-foreground gap-1 font-normal"
            title={`Fear & Greed: ${snapshot.sources.fearGreed} · Market data: ${snapshot.sources.marketTemperature}`}
          >
            {liveFeeds === 2 ? (
              <Signal className="size-3" />
            ) : (
              <Satellite className="size-3" />
            )}
            {liveFeeds}/2 live feeds
          </Badge>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Delta label="BTC 24h" value={mt.btcChange24h} />
          <Delta label="ETH 24h" value={mt.ethChange24h} />
          <Delta label="Total cap 24h" value={mt.totalMarketCapChange24h} />
          <div className="flex flex-col gap-0.5">
            <span className="text-muted-foreground text-[11px] tracking-wide uppercase">
              BTC dominance
            </span>
            <span className="font-mono text-sm tabular-nums">
              {mt.btcDominance === null ? "n/a" : `${mt.btcDominance}%`}
            </span>
          </div>
        </div>

        <Separator />

        <div className="space-y-1.5">
          <h4 className="text-muted-foreground text-[11px] tracking-wide uppercase">
            Primary narrative
          </h4>
          <p className="text-sm leading-relaxed">{snapshot.primaryNarrative}</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <TagBlock title="Macro narratives" items={mt.macroNarratives} />
          <TagBlock title="Technical conditions" items={mt.technicalConditions} />
          <TagBlock title="Live CT memes" items={ctMeta.activeMemes} />
          <TagBlock title="Pop culture raid list" items={ctMeta.popCultureCrossovers} />
        </div>

        <div className="space-y-1.5">
          <h4 className="text-muted-foreground text-[11px] tracking-wide uppercase">
            Lexicon in rotation
          </h4>
          <p className="text-muted-foreground text-xs leading-relaxed">
            {ctMeta.lexicon.join(" · ")}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

function TagBlock({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="space-y-1.5">
      <h4 className="text-muted-foreground text-[11px] tracking-wide uppercase">
        {title}
      </h4>
      <ul className="space-y-1">
        {items.map((item) => (
          <li key={item} className="text-sm leading-snug">
            <span className="text-muted-foreground mr-1.5">▸</span>
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}
