import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";

import { planArchetypeRotation, type Archetype } from "./narrative-matrix";
import { SYSTEM_PROMPT, buildUserPrompt } from "./prompt";
import { composeBatchOffline } from "./offline-composer";
import { mulberry32, seedFromString } from "./sentiment-engine";
import {
  BatchOutputSchema,
  type BatchOutput,
  type GenerateBatchRequest,
  type SentimentSnapshot,
} from "./schemas";

const DEFAULT_MODEL = "claude-opus-5";
const DEFAULT_EFFORT = "high";
const MAX_TOKENS = 32_000;

export type GenerationEngine = "claude" | "offline";

export interface GenerationResult {
  batch: BatchOutput;
  engine: GenerationEngine;
  model: string | null;
  archetypePlan: string[];
  /** Populated when Claude was attempted and failed — the UI surfaces it. */
  warning?: string;
  usage?: {
    inputTokens: number;
    outputTokens: number;
    cacheReadInputTokens: number;
    cacheCreationInputTokens: number;
  };
}

function effortSetting(): "low" | "medium" | "high" | "xhigh" | "max" {
  const raw = (process.env.PULSEGM_EFFORT ?? DEFAULT_EFFORT).toLowerCase();
  const allowed = ["low", "medium", "high", "xhigh", "max"] as const;
  return (allowed as readonly string[]).includes(raw)
    ? (raw as (typeof allowed)[number])
    : DEFAULT_EFFORT;
}

export function hasApiKey(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY?.trim());
}

/**
 * Generate a batch. Prefers Claude with structured outputs; falls back to the
 * deterministic local composer when there's no key, when the caller asks for
 * offline mode, or when the model call fails — the pipeline never dead-ends.
 */
export async function generateBatch(
  snapshot: SentimentSnapshot,
  request: GenerateBatchRequest,
): Promise<GenerationResult> {
  const rand = mulberry32(
    seedFromString(`${snapshot.capturedAt}:${request.count}:${request.steer}`),
  );
  const plan = planArchetypeRotation(
    request.count,
    snapshot.marketTemperature.marketRegime,
    request.archetypes.length > 0 ? request.archetypes : undefined,
    rand,
  );

  if (plan.length === 0) {
    throw new Error("No archetypes selected — pick at least one.");
  }

  const archetypePlan = plan.map((a) => a.id);

  if (request.offline || !hasApiKey()) {
    return {
      batch: composeBatchOffline(snapshot, request, plan),
      engine: "offline",
      model: null,
      archetypePlan,
      warning: request.offline
        ? undefined
        : "ANTHROPIC_API_KEY is not set — served from the deterministic local composer.",
    };
  }

  try {
    return await generateWithClaude(snapshot, request, plan, archetypePlan);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      batch: composeBatchOffline(snapshot, request, plan),
      engine: "offline",
      model: null,
      archetypePlan,
      warning: `Claude call failed (${message}) — served from the deterministic local composer.`,
    };
  }
}

async function generateWithClaude(
  snapshot: SentimentSnapshot,
  request: GenerateBatchRequest,
  plan: Archetype[],
  archetypePlan: string[],
): Promise<GenerationResult> {
  const client = new Anthropic();
  const model = process.env.PULSEGM_MODEL?.trim() || DEFAULT_MODEL;

  const stream = client.messages.stream({
    model,
    max_tokens: MAX_TOKENS,
    thinking: { type: "adaptive" },
    output_config: {
      effort: effortSetting(),
      format: zodOutputFormat(BatchOutputSchema),
    },
    // The matrix is identical on every request, so cache the whole prefix.
    system: [
      {
        type: "text",
        text: SYSTEM_PROMPT,
        cache_control: { type: "ephemeral" },
      },
    ],
    messages: [
      { role: "user", content: buildUserPrompt(snapshot, request, plan) },
    ],
  });

  const message = await stream.finalMessage();

  if (message.stop_reason === "refusal") {
    throw new Error(
      `model declined: ${message.stop_details?.category ?? "unspecified"}`,
    );
  }
  if (message.stop_reason === "max_tokens") {
    throw new Error("response hit max_tokens before the batch closed");
  }

  const text = message.content
    .filter((block): block is Anthropic.TextBlock => block.type === "text")
    .map((block) => block.text)
    .join("");

  if (!text.trim()) {
    throw new Error("model returned no text content");
  }

  const parsed = BatchOutputSchema.safeParse(JSON.parse(text));
  if (!parsed.success) {
    throw new Error(`schema validation failed: ${parsed.error.message}`);
  }

  return {
    batch: normalizeBatch(parsed.data, request),
    engine: "claude",
    model,
    archetypePlan,
    usage: {
      inputTokens: message.usage.input_tokens,
      outputTokens: message.usage.output_tokens,
      cacheReadInputTokens: message.usage.cache_read_input_tokens ?? 0,
      cacheCreationInputTokens: message.usage.cache_creation_input_tokens ?? 0,
    },
  };
}

/**
 * Post-conditions the schema can't express: unique ids, hashtags that actually
 * start with '#', and a Midjourney prompt carrying the requested flags.
 */
function normalizeBatch(
  batch: BatchOutput,
  request: GenerateBatchRequest,
): BatchOutput {
  const seen = new Set<string>();

  return {
    ...batch,
    posts: batch.posts.map((post, index) => {
      let id = slugify(post.id || post.title || `concept-${index + 1}`);
      while (seen.has(id)) id = `${id}-${index + 1}`;
      seen.add(id);

      let mj = post.imagePrompt.midjourneyPrompt.trim();
      if (!/--ar\s/.test(mj)) mj = `${mj} --ar ${request.aspectRatio}`;
      if (!/--v\s/.test(mj)) mj = `${mj} --v 6.1`;
      if (!/--style\s/.test(mj)) mj = `${mj} --style raw`;

      return {
        ...post,
        id,
        imagePrompt: { ...post.imagePrompt, midjourneyPrompt: mj },
        ctPostCopy: {
          ...post.ctPostCopy,
          suggestedHashtags: post.ctPostCopy.suggestedHashtags
            .map((tag) => (tag.startsWith("#") ? tag : `#${tag}`))
            .filter((tag) => tag.length > 1),
        },
      };
    }),
  };
}

export function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || "concept"
  );
}
