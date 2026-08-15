"use client";

import * as React from "react";
import {
  Check,
  Copy,
  Flame,
  ImageIcon,
  Loader2,
  ExternalLink,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { resolveArchetype } from "@/lib/narrative-matrix";
import type { GMPost } from "@/lib/schemas";
import { cn } from "@/lib/utils";

interface RenderState {
  status: "idle" | "loading" | "done" | "error";
  message?: string;
  imageUrl?: string;
  provider?: string;
  jobId?: string;
}

function CopyButton({
  value,
  label = "Copy",
}: {
  value: string;
  label?: string;
}) {
  const [copied, setCopied] = React.useState(false);

  const copy = React.useCallback(async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard is unavailable (insecure origin, denied permission) — the
      // text is on screen and selectable, so fail quietly rather than alerting.
    }
  }, [value]);

  return (
    <Button variant="ghost" size="sm" onClick={copy} className="h-7 gap-1.5 text-xs">
      {copied ? <Check className="size-3" /> : <Copy className="size-3" />}
      {copied ? "Copied" : label}
    </Button>
  );
}

function PromptBlock({
  title,
  body,
}: {
  title: string;
  body: string;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <h4 className="text-muted-foreground text-[11px] tracking-wide uppercase">
          {title}
        </h4>
        <CopyButton value={body} />
      </div>
      <pre className="bg-muted/50 scrollbar-thin max-h-48 overflow-auto rounded-md border p-3 font-mono text-xs leading-relaxed whitespace-pre-wrap">
        {body}
      </pre>
    </div>
  );
}

function ScoreMeter({ score }: { score: number }) {
  const pct = (Math.min(10, Math.max(1, score)) / 10) * 100;
  const hot = score >= 8;
  return (
    <div
      className="flex items-center gap-2"
      title={`Viral potential ${score}/10`}
    >
      <div className="bg-muted h-1.5 w-16 overflow-hidden rounded-full">
        <div
          className={cn(
            "h-full rounded-full transition-[width] duration-500",
            hot ? "bg-[var(--neon)]" : "bg-primary",
          )}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="flex items-center gap-1 font-mono text-xs tabular-nums">
        {hot ? <Flame className="size-3 text-[var(--neon)]" /> : null}
        {score}/10
      </span>
    </div>
  );
}

export function PostCard({
  post,
  aspectRatio,
}: {
  post: GMPost;
  aspectRatio: "16:9" | "1:1" | "9:16";
}) {
  const [render, setRender] = React.useState<RenderState>({ status: "idle" });
  const archetype = resolveArchetype(post.archetype);

  const glyph =
    archetype?.glyph ??
    ["🌿", "📺", "🖼️", "🗿", "🍵", "🛰️"][post.title.length % 6];

  const fullPost = [
    post.ctPostCopy.hook,
    "",
    post.ctPostCopy.body,
    "",
    post.ctPostCopy.callToActionOrVibeCheck,
    "",
    post.ctPostCopy.suggestedHashtags.join(" "),
  ].join("\n");

  const dispatchRender = React.useCallback(async () => {
    setRender({ status: "loading" });
    try {
      const res = await fetch("/api/render-image", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          postId: post.id,
          prompt: post.imagePrompt.fluxPrompt,
          negativePrompt: post.imagePrompt.negativePrompt,
          aspectRatio,
          engine: "flux",
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setRender({
          status: "error",
          message: json.message ?? json.error ?? `HTTP ${res.status}`,
        });
        return;
      }
      setRender({
        status: "done",
        message: json.message,
        imageUrl: json.imageUrl,
        provider: json.provider,
        jobId: json.jobId,
      });
    } catch (error) {
      setRender({
        status: "error",
        message: error instanceof Error ? error.message : "request failed",
      });
    }
  }, [post, aspectRatio]);

  return (
    <Card className="gap-4 overflow-hidden">
      <CardHeader className="gap-2">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <CardTitle className="text-base tracking-tight">
              <span className="mr-2">{glyph}</span>
              {post.title}
            </CardTitle>
            <Badge variant="secondary" className="font-normal">
              {archetype?.shortName ?? post.archetype}
            </Badge>
          </div>
          <ScoreMeter score={post.viralPotentialScore} />
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <p className="text-muted-foreground text-sm leading-relaxed">
          {post.visualSceneDescription}
        </p>

        <Separator />

        <Tabs defaultValue="post">
          <TabsList className="w-full">
            <TabsTrigger value="post">CT post</TabsTrigger>
            <TabsTrigger value="flux">Flux</TabsTrigger>
            <TabsTrigger value="mj">Midjourney</TabsTrigger>
          </TabsList>

          <TabsContent value="post" className="mt-3 space-y-3">
            <div className="rounded-lg border p-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-muted-foreground text-[11px] tracking-wide uppercase">
                  Ready to post
                </span>
                <CopyButton value={fullPost} label="Copy post" />
              </div>
              <p className="text-sm leading-relaxed font-medium">
                {post.ctPostCopy.hook}
              </p>
              <p className="mt-2 text-sm leading-relaxed">
                {post.ctPostCopy.body}
              </p>
              <p className="text-muted-foreground mt-2 text-sm leading-relaxed italic">
                {post.ctPostCopy.callToActionOrVibeCheck}
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {post.ctPostCopy.suggestedHashtags.map((tag) => (
                  <Badge key={tag} variant="outline" className="font-mono">
                    {tag}
                  </Badge>
                ))}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="flux" className="mt-3 space-y-3">
            <PromptBlock title="Flux.1 prompt" body={post.imagePrompt.fluxPrompt} />
            <PromptBlock
              title="Negative prompt"
              body={post.imagePrompt.negativePrompt}
            />
          </TabsContent>

          <TabsContent value="mj" className="mt-3 space-y-3">
            <PromptBlock
              title="Midjourney v6 prompt"
              body={post.imagePrompt.midjourneyPrompt}
            />
            <PromptBlock
              title="Negative prompt"
              body={post.imagePrompt.negativePrompt}
            />
          </TabsContent>
        </Tabs>

        <div className="space-y-2">
          <Button
            variant="outline"
            size="sm"
            className="w-full"
            onClick={dispatchRender}
            disabled={render.status === "loading"}
          >
            {render.status === "loading" ? (
              <>
                <Loader2 className="animate-spin" />
                Dispatching…
              </>
            ) : (
              <>
                <ImageIcon />
                Send to image bridge
              </>
            )}
          </Button>

          {render.status !== "idle" && render.status !== "loading" ? (
            <div
              className={cn(
                "rounded-md border p-3 text-xs leading-relaxed",
                render.status === "error"
                  ? "border-destructive/40 bg-destructive/10"
                  : "bg-muted/40",
              )}
            >
              {render.provider ? (
                <span className="font-mono">[{render.provider}] </span>
              ) : null}
              {render.message ??
                (render.imageUrl ? "Render complete." : "Job queued.")}
              {render.jobId ? (
                <span className="text-muted-foreground block font-mono">
                  job: {render.jobId}
                </span>
              ) : null}
              {render.imageUrl ? (
                <a
                  href={render.imageUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-primary mt-1 inline-flex items-center gap-1 underline underline-offset-2"
                >
                  Open image <ExternalLink className="size-3" />
                </a>
              ) : null}
            </div>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}
