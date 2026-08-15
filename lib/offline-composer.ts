import type { Archetype } from "./narrative-matrix";
import { mulberry32, seedFromString } from "./sentiment-engine";
import type {
  BatchOutput,
  GenerateBatchRequest,
  GMPost,
  MarketRegime,
  SentimentSnapshot,
} from "./schemas";

/**
 * The deterministic composer.
 *
 * PulseGM has to be demoable with no API key and has to keep serving when the
 * model call fails, so this builds a schema-valid batch out of the narrative
 * matrix plus the live snapshot. Same day + same request = same batch.
 */

const TITLE_STEMS: Record<string, string[]> = {
  "solarpunk-horizon": [
    "CANOPY CLOSE",
    "GREEN MONOLITH",
    "FIRST LIGHT PROTOCOL",
    "VINE & GLASS",
    "SOLAR SETTLEMENT",
  ],
  "retro-anime-den": [
    "PHOSPHOR DAWN",
    "COLD RAMEN",
    "TAPE HISS",
    "BLINDS AT 06:00",
    "SIGNAL LOST",
  ],
  "memetic-high-art": [
    "THE SEED PHRASE",
    "WHALE ASCENDANT",
    "SAINT OF SLIPPAGE",
    "GILDED EXIT",
    "ANNUNCIATION",
  ],
  "grindset-monolith": [
    "SLAB & FOG",
    "ONE ESPRESSO",
    "NO HORIZON",
    "CARVED TICKER",
    "WIND TEST",
  ],
  "cyber-diner": [
    "MATCHA PROTOCOL",
    "BOOTH SIX",
    "WET NEON",
    "REFILL SZN",
    "CHROME COUNTER",
  ],
  "astro-explorer": [
    "RING RISE",
    "GANTRY COFFEE",
    "TERMINATOR LINE",
    "AMBER PANEL",
    "LONG ORBIT",
  ],
};

// Six per regime so a full six-concept batch never repeats a hook.
const HOOKS: Record<MarketRegime, string[]> = {
  "Ultra-Bullish": [
    "gm to everyone who never got the chance to sell.",
    "gm. the chart is doing that thing again.",
    "gm — statistically, someone reading this is not going to sleep tonight.",
    "gm. the timeline has stopped being funny and started being loud.",
    "gm to the people who are about to learn what a top feels like.",
    "gm. everything is green and nobody is thinking clearly.",
  ],
  "Cautious Bull": [
    "gm. green, but the quiet kind.",
    "gm to the people who bought this three months ago and said nothing.",
    "gm. still early enough to be embarrassing.",
    "gm — the tape is behaving, which is its own kind of suspicious.",
    "gm to slow accumulation and unremarkable candles.",
    "gm. nothing to brag about yet, which is usually the good part.",
  ],
  "Crab/Consolidation": [
    "gm. nothing happened. again.",
    "gm from inside the range.",
    "gm to the flat candles and the people watching them.",
    "gm. the chart has been the same shape for eleven days.",
    "gm to everyone refreshing a price that isn't moving.",
    "gm. the market is thinking about it.",
  ],
  "Bear Relief": [
    "gm. we bounced. no one is celebrating yet.",
    "gm to the first green candle in a while.",
    "gm — cautiously, hands where we can see them.",
    "gm. it stopped going down, which counts for something.",
    "gm to the people who never left, and the ones just coming back.",
    "gm. relief is not recovery, but it'll do for a morning.",
  ],
  Capitulation: [
    "gm anyway.",
    "gm to whoever is still opening the app.",
    "gm. the chart is a formality this morning.",
    "gm — no notes, just coffee.",
    "gm to everyone quietly not checking their portfolio.",
    "gm. today the only green thing is the plant on your desk.",
  ],
};

const BODIES: Record<MarketRegime, string[]> = {
  "Ultra-Bullish": [
    "Everyone looks like a genius in a vertical market — the trick is remembering that when it stops being vertical.",
    "The hardest part of a run isn't buying it, it's not narrating it to everyone you know.",
    "Conviction is cheap at these levels. It was expensive when it mattered.",
    "Green weeks make people forget they have a plan. Read yours before you read the chart.",
    "The people who look calmest today decided how they'd behave months ago.",
    "Nothing compounds like restraint, which is unfortunate, because nothing is less fun.",
  ],
  "Cautious Bull": [
    "The best positions are the ones you stopped checking hourly. Coffee, then charts, in that order.",
    "Slow green is the only green that survives the weekend.",
    "Nobody posts about the trade they're still patiently in. That's usually the one working.",
    "Quiet strength is harder to sit through than a crash. Fewer people to talk to about it.",
    "Boring uptrends build more wealth than exciting ones. They just don't trend.",
    "You don't need a thesis for every candle. You need one for the position.",
  ],
  "Crab/Consolidation": [
    "Ranges are just the market rebuilding conviction in public. Boring is a phase, not a verdict.",
    "Nothing happening is a market condition, not a personal failure.",
    "The chop is where positions change hands quietly and everyone claims it was their plan.",
    "Sideways is the market's way of finding out who actually wanted to be here.",
    "The range is doing more for your discipline than any green week ever did.",
    "Most of the work in a flat market happens away from the screen.",
  ],
  "Bear Relief": [
    "One green candle isn't a trend, but it is permission to open the app again.",
    "Relief rallies exist to remind you what your risk tolerance actually is.",
    "Bouncing isn't recovering. Both are still better than yesterday.",
    "The bottom is only obvious to people describing it afterwards.",
    "You find out what you actually believe on the second red day, not the first green one.",
    "Recoveries start looking like noise and end looking inevitable. We're in the noise part.",
  ],
  Capitulation: [
    "Everyone becomes a long-term investor at the same time, and it's always today.",
    "Down days sort the people who have a thesis from the people who had momentum.",
    "The chart owes you nothing this morning. Make the coffee anyway.",
    "Nobody built anything durable during a week that felt good.",
    "The position sizing you regret today is the lesson you keep for years.",
    "Being early and being wrong feel identical right up until they don't.",
  ],
};

const CTAS = [
  "What's the one position you're not touching this week?",
  "Quote this with the chart you're actually watching.",
  "Vibe check: conviction, cope, or coffee?",
  "Reply with your setup. No screenshots of green only.",
  "Who else is up at this hour and pretending it's discipline?",
  "Rate this morning out of ten. Be honest.",
];

const BROAD_TAGS = ["#GM", "#gmgm", "#CryptoTwitter", "#CT"];
const DEGEN_TAGS = ["#degen", "#wagmi", "#buidl", "#touchgrass", "#upOnly"];

const BASE_NEGATIVE =
  "text artifacts, garbled lettering, watermark, signature, logo, extra fingers, distorted hands, malformed faces, low resolution, jpeg compression";

/**
 * Rotate through a pool by position, with a per-batch random offset. Guarantees
 * no repeats while the batch is smaller than the pool — plain random picking
 * collides constantly at six concepts and three hooks.
 */
function rotate<T>(items: readonly T[], index: number, offset: number): T {
  return items[(index + offset) % items.length];
}

function pickN<T>(items: readonly T[], n: number, rand: () => number): T[] {
  const pool = [...items];
  const out: T[] = [];
  while (out.length < Math.min(n, items.length)) {
    out.push(pool.splice(Math.floor(rand() * pool.length), 1)[0]);
  }
  return out;
}

function narrativeTag(narrative: string): string {
  const word = narrative
    .split(/\s+/)
    .find((w) => w.length > 4 && /^[A-Za-z]+$/.test(w));
  return `#${(word ?? "macro").replace(/[^A-Za-z]/g, "").toLowerCase()}`;
}

/** Per-batch rotation offsets so two runs of the same batch don't read alike. */
interface CopyOffsets {
  hook: number;
  body: number;
  cta: number;
  title: number;
}

function composePost(
  archetype: Archetype,
  snapshot: SentimentSnapshot,
  request: GenerateBatchRequest,
  index: number,
  rand: () => number,
  usedTitles: Set<string>,
  offsets: CopyOffsets,
): GMPost {
  const regime = snapshot.marketTemperature.marketRegime;
  const anchors = pickN(archetype.visualAnchors, 3, rand);
  const macro =
    snapshot.marketTemperature.macroNarratives[
      index % snapshot.marketTemperature.macroNarratives.length
    ];
  const technical =
    snapshot.marketTemperature.technicalConditions[
      index % snapshot.marketTemperature.technicalConditions.length
    ];
  const meme =
    snapshot.ctMeta.activeMemes[index % snapshot.ctMeta.activeMemes.length];

  const stems = TITLE_STEMS[archetype.id] ?? [archetype.shortName.toUpperCase()];
  let title = rotate(stems, index, offsets.title);
  for (let attempt = 1; usedTitles.has(title) && attempt <= stems.length; attempt += 1) {
    title = rotate(stems, index + attempt, offsets.title);
  }
  if (usedTitles.has(title)) title = `${title} II`;
  usedTitles.add(title);

  const visualSceneDescription = [
    `${anchors[0].charAt(0).toUpperCase()}${anchors[0].slice(1)}, with ${anchors[1]} holding the mid-ground and ${anchors[2]} anchoring the edge of frame.`,
    `Lighting is ${archetype.lighting}; the focal point is the point where the human element meets the market element, and everything else falls away in ${archetype.camera.includes("deep focus") ? "deep focus" : "soft falloff"}.`,
    `Camera: ${archetype.camera}.`,
    `Symbolically the scene reads as "${macro}" arriving in a room that has not caught up yet — ${technical.toLowerCase()}, with the emotional register sitting at ${snapshot.fearGreed.emotionalTone.toLowerCase()}.`,
  ].join(" ");

  const fluxPrompt = `${anchors[0]}, ${anchors[1]} just behind it, ${anchors[2]} at the edge of the frame, ${archetype.lighting}, shot ${archetype.camera}, rendered as ${archetype.artDirection}, the mood is ${archetype.copyTone.split("—")[0].trim()}, a quiet morning scene that reads as ${macro.toLowerCase()} landing on a ${snapshot.marketTemperature.regime.toLowerCase()} tape, cinematic and unhurried, no on-screen text`;

  const midjourneyPrompt = [
    anchors.join(", "),
    archetype.lighting,
    archetype.camera,
    archetype.artDirection,
    `reference: ${archetype.references.join(" meets ")}`,
    `--ar ${request.aspectRatio} --v 6.1 --style raw`,
  ].join(", ");

  const hook = rotate(HOOKS[regime], index, offsets.hook);
  const body = rotate(BODIES[regime], index, offsets.body);

  // Cycle the broad/degen tags by index so a batch doesn't end up with the
  // same #wagmi on every card.
  const hashtags = [
    BROAD_TAGS[index % BROAD_TAGS.length],
    narrativeTag(macro),
    DEGEN_TAGS[(index + Math.floor(rand() * DEGEN_TAGS.length)) % DEGEN_TAGS.length],
    `#${archetype.shortName.replace(/[^A-Za-z]/g, "")}`,
  ];

  // Affinity for today's regime is a decent proxy for how well the concept lands.
  const affinity = archetype.affinity[regime];
  const viralPotentialScore = Math.min(
    10,
    Math.max(1, Math.round(4 + affinity * 4 + rand() * 2)),
  );

  return {
    id: `${archetype.id}-${index + 1}`,
    archetype: archetype.name,
    title,
    visualSceneDescription,
    imagePrompt: {
      fluxPrompt,
      midjourneyPrompt,
      negativePrompt: `${archetype.negativePromptSeed}, ${BASE_NEGATIVE}`,
    },
    ctPostCopy: {
      hook,
      body,
      callToActionOrVibeCheck: rotate(CTAS, index, offsets.cta),
      suggestedHashtags: hashtags,
    },
    viralPotentialScore,
  };
}

export function composeBatchOffline(
  snapshot: SentimentSnapshot,
  request: GenerateBatchRequest,
  plan: Archetype[],
): BatchOutput {
  const rand = mulberry32(
    seedFromString(
      `${snapshot.capturedAt.slice(0, 13)}|${request.count}|${request.steer}|${request.aspectRatio}`,
    ),
  );
  const usedTitles = new Set<string>(request.collisionLedger);
  const offsets = {
    hook: Math.floor(rand() * 12),
    body: Math.floor(rand() * 12),
    cta: Math.floor(rand() * 12),
    title: Math.floor(rand() * 12),
  };

  return {
    marketContext: {
      sentimentScore: snapshot.fearGreed.value,
      marketRegime: snapshot.marketTemperature.marketRegime,
      primaryNarrative: snapshot.primaryNarrative,
      dominantEmotion: snapshot.fearGreed.emotionalTone,
    },
    posts: plan.map((archetype, index) =>
      composePost(archetype, snapshot, request, index, rand, usedTitles, offsets),
    ),
  };
}
