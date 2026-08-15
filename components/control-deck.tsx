"use client";

import { Loader2, Sparkles, Wand2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { ARCHETYPES } from "@/lib/narrative-matrix";
import type { MarketRegime } from "@/lib/schemas";
import { cn } from "@/lib/utils";

export interface BatchControls {
  count: number;
  archetypes: string[];
  steer: string;
  aspectRatio: "16:9" | "1:1" | "9:16";
  offline: boolean;
  avoidRepeats: boolean;
}

export function ControlDeck({
  controls,
  onChange,
  onGenerate,
  generating,
  regime,
  hasApiKey,
  ledgerSize,
}: {
  controls: BatchControls;
  onChange: (next: BatchControls) => void;
  onGenerate: () => void;
  generating: boolean;
  regime: MarketRegime | null;
  hasApiKey: boolean;
  ledgerSize: number;
}) {
  const set = <K extends keyof BatchControls>(
    key: K,
    value: BatchControls[K],
  ) => onChange({ ...controls, [key]: value });

  const toggleArchetype = (id: string) => {
    const active = controls.archetypes.includes(id);
    const next = active
      ? controls.archetypes.filter((a) => a !== id)
      : [...controls.archetypes, id];
    // An empty selection means "the whole matrix" — never let it become a dead end.
    set("archetypes", next);
  };

  const selection =
    controls.archetypes.length === 0 ? ARCHETYPES.map((a) => a.id) : controls.archetypes;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Wand2 className="size-4 text-[var(--neon)]" />
          Batch control deck
        </CardTitle>
        <CardDescription>
          Pick the archetypes, set the size, add a steer. The engine handles the rotation.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label htmlFor="count">Concepts in batch</Label>
            <span className="font-mono text-sm tabular-nums">{controls.count}</span>
          </div>
          <Slider
            id="count"
            min={1}
            max={12}
            step={1}
            value={[controls.count]}
            onValueChange={([v]) => set("count", v)}
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>Creative narrative matrix</Label>
            {controls.archetypes.length > 0 ? (
              <Button
                variant="link"
                size="sm"
                className="h-auto p-0 text-xs"
                onClick={() => set("archetypes", [])}
              >
                use all
              </Button>
            ) : (
              <span className="text-muted-foreground text-xs">all 6 in rotation</span>
            )}
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {ARCHETYPES.map((archetype) => {
              const active = selection.includes(archetype.id);
              const affinity = regime ? archetype.affinity[regime] : 0.5;
              return (
                <button
                  key={archetype.id}
                  type="button"
                  onClick={() => toggleArchetype(archetype.id)}
                  aria-pressed={active}
                  className={cn(
                    "group rounded-lg border p-3 text-left transition-colors",
                    active
                      ? "border-primary/50 bg-primary/5"
                      : "border-border hover:bg-accent/40 opacity-60",
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-sm font-medium">
                      <span className="mr-1.5">{archetype.glyph}</span>
                      {archetype.shortName}
                    </span>
                    {regime ? (
                      <Badge
                        variant="secondary"
                        className="shrink-0 font-mono text-[10px]"
                        title={`Affinity for ${regime}`}
                      >
                        {Math.round(affinity * 100)}%
                      </Badge>
                    ) : null}
                  </div>
                  <p className="text-muted-foreground mt-1 line-clamp-2 text-xs leading-snug">
                    {archetype.vibe}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="steer">Creative director steer</Label>
          <Textarea
            id="steer"
            placeholder="e.g. lean harder into the absurdist register today, and keep at least one concept indoors before sunrise"
            value={controls.steer}
            onChange={(e) => set("steer", e.target.value)}
            className="min-h-20"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="aspect">Aspect ratio</Label>
            <Select
              value={controls.aspectRatio}
              onValueChange={(v) =>
                set("aspectRatio", v as BatchControls["aspectRatio"])
              }
            >
              <SelectTrigger id="aspect">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="16:9">16:9 — timeline banner</SelectItem>
                <SelectItem value="1:1">1:1 — square post</SelectItem>
                <SelectItem value="9:16">9:16 — story / vertical</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
              <div className="space-y-0.5">
                <Label htmlFor="avoid" className="text-sm">
                  Avoid repeats
                </Label>
                <p className="text-muted-foreground text-xs">
                  {ledgerSize} title{ledgerSize === 1 ? "" : "s"} on the ledger
                </p>
              </div>
              <Switch
                id="avoid"
                checked={controls.avoidRepeats}
                onCheckedChange={(v) => set("avoidRepeats", v)}
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
          <div className="space-y-0.5">
            <Label htmlFor="offline" className="text-sm">
              Local composer
            </Label>
            <p className="text-muted-foreground text-xs">
              {hasApiKey
                ? "Skip Claude and compose deterministically."
                : "No ANTHROPIC_API_KEY set — batches come from the local composer."}
            </p>
          </div>
          <Switch
            id="offline"
            checked={controls.offline || !hasApiKey}
            disabled={!hasApiKey}
            onCheckedChange={(v) => set("offline", v)}
          />
        </div>

        <Button
          onClick={onGenerate}
          disabled={generating}
          size="lg"
          className="w-full"
        >
          {generating ? (
            <>
              <Loader2 className="animate-spin" />
              Composing batch…
            </>
          ) : (
            <>
              <Sparkles />
              Generate {controls.count} concept{controls.count === 1 ? "" : "s"}
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
}
