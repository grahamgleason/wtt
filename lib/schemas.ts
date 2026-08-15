import { z } from "zod";

/**
 * The contract every batch — model-generated or locally composed — must satisfy.
 * This is the single source of truth: the API route validates against it, the UI
 * types off it, and the exporters read it.
 */
export const BatchOutputSchema = z.object({
  marketContext: z.object({
    sentimentScore: z.number().min(0).max(100),
    marketRegime: z.enum([
      "Ultra-Bullish",
      "Cautious Bull",
      "Crab/Consolidation",
      "Bear Relief",
      "Capitulation",
    ]),
    primaryNarrative: z.string(),
    dominantEmotion: z.string(),
  }),
  posts: z.array(
    z.object({
      id: z.string(),
      archetype: z.string(),
      title: z.string(),
      visualSceneDescription: z
        .string()
        .describe(
          "Rich breakdown of lighting, focal point, mood, camera angle, and narrative symbolism",
        ),
      imagePrompt: z.object({
        fluxPrompt: z
          .string()
          .describe(
            "Optimized for Flux.1 with natural language, lighting, art style, and framing",
          ),
        midjourneyPrompt: z
          .string()
          .describe(
            "Optimized for Midjourney v6 with style flags, aspect ratio --ar 16:9 or --ar 1:1, --v 6.1 --style raw",
          ),
        negativePrompt: z.string(),
      }),
      ctPostCopy: z.object({
        hook: z
          .string()
          .describe("Punchy GM hook matching the day's market temperature"),
        body: z
          .string()
          .describe("Inspiring or witty 1-2 sentence market/life insight"),
        callToActionOrVibeCheck: z.string(),
        suggestedHashtags: z.array(z.string()),
      }),
      viralPotentialScore: z.number().min(1).max(10),
    }),
  ),
});

export type BatchOutput = z.infer<typeof BatchOutputSchema>;
export type GMPost = BatchOutput["posts"][number];
export type MarketContext = BatchOutput["marketContext"];
export type MarketRegime = MarketContext["marketRegime"];

/* -------------------------------------------------------------------------- */
/*  Sentiment engine output                                                    */
/* -------------------------------------------------------------------------- */

export const MarketTemperatureSchema = z.object({
  regime: z.enum(["Bullish", "Bearish", "Sideways"]),
  marketRegime: z.enum([
    "Ultra-Bullish",
    "Cautious Bull",
    "Crab/Consolidation",
    "Bear Relief",
    "Capitulation",
  ]),
  macroNarratives: z.array(z.string()),
  technicalConditions: z.array(z.string()),
  btcDominance: z.number().nullable(),
  btcChange24h: z.number().nullable(),
  ethChange24h: z.number().nullable(),
  totalMarketCapChange24h: z.number().nullable(),
});

export const FearGreedSchema = z.object({
  value: z.number().min(0).max(100),
  classification: z.string(),
  emotionalTone: z.enum([
    "Despair",
    "Cautious Disbelief",
    "Hope",
    "Pure Euphoria",
    "Overleveraged Delusion",
  ]),
});

export const CTMetaSchema = z.object({
  lexicon: z.array(z.string()),
  popCultureCrossovers: z.array(z.string()),
  activeMemes: z.array(z.string()),
});

export const SentimentSnapshotSchema = z.object({
  capturedAt: z.string(),
  sources: z.object({
    fearGreed: z.enum(["live", "simulated"]),
    marketTemperature: z.enum(["live", "simulated"]),
  }),
  fearGreed: FearGreedSchema,
  marketTemperature: MarketTemperatureSchema,
  ctMeta: CTMetaSchema,
  primaryNarrative: z.string(),
  dominantEmotion: z.string(),
});

export type SentimentSnapshot = z.infer<typeof SentimentSnapshotSchema>;
export type MarketTemperature = z.infer<typeof MarketTemperatureSchema>;
export type FearGreed = z.infer<typeof FearGreedSchema>;
export type CTMeta = z.infer<typeof CTMetaSchema>;

/* -------------------------------------------------------------------------- */
/*  API request payloads                                                       */
/* -------------------------------------------------------------------------- */

export const GenerateBatchRequestSchema = z.object({
  count: z.number().int().min(1).max(12).default(6),
  /** Archetype ids to draw from. Empty = the full matrix. */
  archetypes: z.array(z.string()).default([]),
  /** Free-form creative director steer, folded into the system prompt. */
  steer: z.string().max(2000).default(""),
  aspectRatio: z.enum(["16:9", "1:1", "9:16"]).default("16:9"),
  /** Titles already generated — the model is told not to repeat them. */
  collisionLedger: z.array(z.string()).default([]),
  /** Pass a snapshot straight through; omit to have the route fetch a fresh one. */
  snapshot: SentimentSnapshotSchema.optional(),
  /** Force the deterministic composer even when an API key is present. */
  offline: z.boolean().default(false),
});

export type GenerateBatchRequest = z.infer<typeof GenerateBatchRequestSchema>;

export const ExportRequestSchema = z.object({
  format: z.enum(["json", "csv", "markdown", "prompts", "thread"]),
  batch: BatchOutputSchema,
});

export type ExportRequest = z.infer<typeof ExportRequestSchema>;

export const RenderImageRequestSchema = z.object({
  postId: z.string(),
  prompt: z.string().min(1),
  negativePrompt: z.string().default(""),
  aspectRatio: z.enum(["16:9", "1:1", "9:16"]).default("16:9"),
  engine: z.enum(["flux", "midjourney"]).default("flux"),
});

export type RenderImageRequest = z.infer<typeof RenderImageRequestSchema>;
