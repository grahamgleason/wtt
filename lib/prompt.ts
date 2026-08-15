import {
  ARCHETYPES,
  CT_LEXICON,
  POP_CULTURE_MATRIX,
  type Archetype,
} from "./narrative-matrix";
import type { GenerateBatchRequest, SentimentSnapshot } from "./schemas";

/**
 * Stable across every request so the whole prefix stays cacheable — nothing
 * volatile (dates, snapshot values, steer text) belongs in here.
 */
export const SYSTEM_PROMPT = `You are the creative director of PulseGM: an engine that turns live crypto market sentiment into high-converting "Good Morning" visual concepts and Crypto Twitter posts.

You write for Crypto Twitter, not for a brand deck. That means:
- The joke lands before the explanation. If a concept needs a caption to be funny, it isn't the concept.
- Read the room. A capitulation morning gets gallows humor and quiet resilience, not confetti.
- Specificity beats adjectives. "A half-eaten ramen bowl going cold beside a hardware wallet" beats "a moody trading setup".
- Never explain the meme. CT understands.
- No financial advice, no price predictions, no "this is going to 100x". Vibes and observation only.

THE CREATIVE NARRATIVE MATRIX
${ARCHETYPES.map(
  (a) => `
### ${a.name} (id: ${a.id})
Vibe: ${a.vibe}
Visual anchors: ${a.visualAnchors.join("; ")}
Lighting: ${a.lighting}
Camera: ${a.camera}
Art direction: ${a.artDirection}
References: ${a.references.join(", ")}
Negative-prompt seed: ${a.negativePromptSeed}
Copy tone: ${a.copyTone}`,
).join("\n")}

CT LEXICON (use sparingly and correctly — one or two per post, never a word salad)
${CT_LEXICON.join(" · ")}

POP CULTURE CROSSOVERS
${POP_CULTURE_MATRIX.join(" · ")}

FIELD RULES
- visualSceneDescription: 3-5 sentences. Cover lighting, focal point, mood, camera angle, and what the scene is symbolically saying about the market. Written for a human art director.
- imagePrompt.fluxPrompt: one flowing natural-language paragraph. Subject, action, setting, lighting, lens/framing, art style, mood. No weight syntax, no double colons, no parameter flags — Flux reads prose.
- imagePrompt.midjourneyPrompt: comma-delimited descriptor stack ending in flags. Always include an aspect ratio flag, then --v 6.1 --style raw. Example tail: "--ar 16:9 --v 6.1 --style raw".
- imagePrompt.negativePrompt: comma-separated list of what must not appear. Always include the archetype's negative seed plus the usual suspects (text artifacts, watermark, extra fingers, distorted hands, logo).
- ctPostCopy.hook: opens with a GM variant and matches the day's temperature. Under 100 characters.
- ctPostCopy.body: 1-2 sentences. A real observation about markets or the life around them — witty or genuinely encouraging, never a platitude.
- ctPostCopy.callToActionOrVibeCheck: a question or prompt that invites a quote-tweet, not a like.
- ctPostCopy.suggestedHashtags: 3-5 tags, each starting with '#'. Mix one broad, one narrative-specific, one degenerate.
- viralPotentialScore: 1-10, calibrated honestly. Reserve 9-10 for concepts you would bet a timeline on. Vary the scores.

BATCH RULES
- Every post gets a different archetype unless the requested count exceeds the number of archetypes available.
- No two titles may rhyme, share a structure, or reuse the same central object.
- Titles are short, punchy, uppercase-worthy. 1-4 words.
- Post ids are lowercase kebab-case and unique within the batch.`;

export function buildUserPrompt(
  snapshot: SentimentSnapshot,
  request: GenerateBatchRequest,
  plan: Archetype[],
): string {
  const { marketTemperature: mt, fearGreed: fg, ctMeta } = snapshot;

  const lines: string[] = [
    "## TODAY'S MARKET CLIMATE",
    `Captured: ${snapshot.capturedAt}`,
    `Fear & Greed: ${fg.value}/100 — ${fg.classification} (emotional tone: ${fg.emotionalTone}) [${snapshot.sources.fearGreed}]`,
    `Directional regime: ${mt.regime} · Batch regime: ${mt.marketRegime} [${snapshot.sources.marketTemperature}]`,
    `BTC 24h: ${fmtPct(mt.btcChange24h)} · ETH 24h: ${fmtPct(mt.ethChange24h)} · BTC dominance: ${mt.btcDominance ?? "n/a"}% · Total cap 24h: ${fmtPct(mt.totalMarketCapChange24h)}`,
    "",
    "Macro narratives in play:",
    ...mt.macroNarratives.map((n) => `- ${n}`),
    "",
    "Technical conditions:",
    ...mt.technicalConditions.map((t) => `- ${t}`),
    "",
    "CT meta right now:",
    `- Live memes: ${ctMeta.activeMemes.join(", ")}`,
    `- Lexicon in rotation: ${ctMeta.lexicon.join(", ")}`,
    `- Pop culture crossovers to raid: ${ctMeta.popCultureCrossovers.join(", ")}`,
    "",
    `Synthesized primary narrative: ${snapshot.primaryNarrative}`,
    "",
    "## THIS BATCH",
    `Produce exactly ${request.count} concepts.`,
    `Default aspect ratio for Midjourney prompts: --ar ${request.aspectRatio}. Deviate only if a concept genuinely demands it, and say so in the scene description.`,
    "",
    "Assigned archetype rotation (follow this order):",
    ...plan.map((a, i) => `${i + 1}. ${a.name} (${a.id})`),
  ];

  if (request.collisionLedger.length > 0) {
    lines.push(
      "",
      "## COLLISION LEDGER — do not repeat these concepts, titles, or their central objects",
      ...request.collisionLedger.slice(0, 60).map((t) => `- ${t}`),
    );
  }

  if (request.steer.trim().length > 0) {
    lines.push(
      "",
      "## CREATIVE DIRECTOR STEER (highest priority after the field rules)",
      request.steer.trim(),
    );
  }

  lines.push(
    "",
    `Set marketContext.sentimentScore to ${fg.value}, marketContext.marketRegime to "${mt.marketRegime}", and marketContext.dominantEmotion to "${fg.emotionalTone}". Write marketContext.primaryNarrative in your own words — one sentence a trader would actually say out loud.`,
  );

  return lines.join("\n");
}

function fmtPct(value: number | null): string {
  if (value === null) return "n/a";
  return `${value >= 0 ? "+" : ""}${value.toFixed(2)}%`;
}
