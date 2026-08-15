import type { FearGreed, MarketRegime } from "./schemas";

/**
 * The Creative Narrative Matrix.
 *
 * Six visual archetypes, each tuned to a slice of the emotional/regime space.
 * `affinity` is how strongly the archetype wants to be picked for a given
 * market regime (0–1); the batch planner uses it to weight selection so a
 * capitulation morning doesn't get six solarpunk utopias.
 */
export interface Archetype {
  id: string;
  name: string;
  shortName: string;
  /** Emoji used as the card glyph in the UI. */
  glyph: string;
  vibe: string;
  /** Concrete visual anchors the prompt builder can lean on. */
  visualAnchors: string[];
  lighting: string;
  camera: string;
  artDirection: string;
  /** Reference points for style transfer. */
  references: string[];
  negativePromptSeed: string;
  copyTone: string;
  affinity: Record<MarketRegime, number>;
}

export const ARCHETYPES: Archetype[] = [
  {
    id: "solarpunk-horizon",
    name: "The Solarpunk / Optimistic Horizon",
    shortName: "Solarpunk Horizon",
    glyph: "🌿",
    vibe: "Rejuvenating, lush greenery intertwined with sleek futuristic high-rises, golden hour sunlight, ETH/BTC crystal monoliths powering floating cities, coffee brewing over holographic charting tables.",
    visualAnchors: [
      "vertical gardens spilling off mirrored megastructures",
      "an ETH crystal monolith humming with contained light",
      "a floating city tethered by cables of living vine",
      "a ceramic pour-over rig steaming above a holographic candlestick table",
      "solar sails catching first light over a green canopy",
    ],
    lighting:
      "golden hour rim light, volumetric god rays filtering through foliage, warm bounce off brushed brass",
    camera:
      "wide establishing shot, 24mm, slight low angle so the towers read heroic, deep focus",
    artDirection:
      "hyper-clean solarpunk concept art, saturated emerald and honey-gold palette, glass-and-plant material study",
    references: [
      "Studio Ghibli backgrounds",
      "Syd Mead optimism",
      "Nausicaä greenery",
    ],
    negativePromptSeed:
      "grime, dystopia, smog, decay, muddy colors, cluttered UI overlays",
    copyTone: "expansive, generous, quietly triumphant — abundance energy",
    affinity: {
      "Ultra-Bullish": 1,
      "Cautious Bull": 0.75,
      "Crab/Consolidation": 0.3,
      "Bear Relief": 0.35,
      Capitulation: 0.1,
    },
  },
  {
    id: "retro-anime-den",
    name: "The 90s Retro-Anime Trading Den",
    shortName: "Retro-Anime Den",
    glyph: "📺",
    vibe: "Lo-fi aesthetic, CRT monitors with glowing green candle charts, cluttered desk with ramen bowls and hardware wallets, morning light breaking through rainy neon city blinds.",
    visualAnchors: [
      "a stack of CRT monitors bleeding green phosphor candles",
      "a half-eaten ramen bowl going cold beside a hardware wallet",
      "cassette decks, tangled cables, a desk fan on its last legs",
      "venetian blinds slicing dawn across a smoke-hazed room",
      "rain streaking neon signage on the glass outside",
    ],
    lighting:
      "CRT phosphor glow versus cold blue dawn, practical desk lamp, heavy atmospheric haze",
    camera:
      "intimate medium shot over the subject's shoulder, 35mm, shallow depth of field, slight film grain",
    artDirection:
      "90s cel-animation aesthetic, hand-painted background plates, chromatic aberration, VHS scanline texture",
    references: [
      "Cowboy Bebop interiors",
      "Akira night city",
      "Serial Experiments Lain",
    ],
    negativePromptSeed:
      "modern flat UI, clean minimalism, 3D render look, oversaturated HDR",
    copyTone: "nocturnal, wry, been-here-before — the long-session veteran",
    affinity: {
      "Ultra-Bullish": 0.4,
      "Cautious Bull": 0.7,
      "Crab/Consolidation": 0.85,
      "Bear Relief": 0.8,
      Capitulation: 0.6,
    },
  },
  {
    id: "memetic-high-art",
    name: "The Absurdist / Memetic High-Art",
    shortName: "Memetic High-Art",
    glyph: "🖼️",
    vibe: "Renaissance oil painting meets modern surrealism; mythological figures checking cold storage ledgers, cosmic whales breaching through clouds of digital gold, hyper-detailed Wes Anderson color palettes.",
    visualAnchors: [
      "a robed titan squinting at a seed phrase carved in marble",
      "a cosmic whale breaching a cloudbank of falling gold coins",
      "cherubs replaced by tiny floating liquidation notices",
      "a gilded ornate frame around an absurd modern object",
      "a symmetrical banquet table of degens rendered as an altarpiece",
    ],
    lighting:
      "chiaroscuro key light, single dramatic source, deep velvet shadow, gold leaf catching the highlight",
    camera:
      "static frontal museum-portrait composition, perfect symmetry, medium-long lens compression",
    artDirection:
      "Baroque oil painting technique with visible brushwork, Wes Anderson pastel-and-ochre palette, absurdist juxtaposition played completely straight",
    references: [
      "Caravaggio lighting",
      "Wes Anderson symmetry",
      "Magritte deadpan surrealism",
    ],
    negativePromptSeed:
      "photorealism, modern photography, snapshot framing, digital airbrush",
    copyTone: "mock-reverent, grandiose, absurdist — scripture for degenerates",
    affinity: {
      "Ultra-Bullish": 0.9,
      "Cautious Bull": 0.6,
      "Crab/Consolidation": 0.7,
      "Bear Relief": 0.45,
      Capitulation: 0.5,
    },
  },
  {
    id: "grindset-monolith",
    name: "The Minimalist Solitude / Grindset Monolith",
    shortName: "Grindset Monolith",
    glyph: "🗿",
    vibe: "Brutalist architecture overlooking a misty mountain or endless ocean, single figure drinking espresso while looking at a massive monolithic Bitcoin ticker carved from marble.",
    visualAnchors: [
      "a raw board-formed concrete terrace cantilevered over fog",
      "a marble monolith with a single ticker chiselled into its face",
      "one small figure, espresso cup, absolute stillness",
      "an infinity of grey ocean with no horizon line",
      "a lone cypress bent by wind against the slab",
    ],
    lighting:
      "flat diffuse overcast light, soft ambient occlusion, near-monochrome with one warm accent",
    camera:
      "extreme wide, figure tiny in frame, centered composition, 50mm, tripod-locked stillness",
    artDirection:
      "minimalist architectural photography, brutalist material study, restrained greyscale palette with a single warm note",
    references: [
      "Tadao Ando concrete",
      "Hiroshi Sugimoto seascapes",
      "Denis Villeneuve negative space",
    ],
    negativePromptSeed:
      "clutter, busy detail, neon, crowds, text overlays, lens flare",
    copyTone: "spare, disciplined, unbothered — conviction without volume",
    affinity: {
      "Ultra-Bullish": 0.25,
      "Cautious Bull": 0.55,
      "Crab/Consolidation": 1,
      "Bear Relief": 0.7,
      Capitulation: 0.75,
    },
  },
  {
    id: "cyber-diner",
    name: "The Cyber-Diner / Neo-Tokyo Breakfast",
    shortName: "Cyber-Diner",
    glyph: "🍵",
    vibe: "Holographic menus, robot baristas pouring glowing matcha lattes, neon signage reflecting off wet pavement, diverse crew of digital nomads strategizing at a booth.",
    visualAnchors: [
      "a robot barista's articulated arm pouring luminous matcha",
      "holographic menu boards flickering above a chrome counter",
      "a corner booth crowded with laptops, chargers and half-finished plates",
      "wet asphalt outside mirroring pink and cyan signage",
      "steam curling past a window fogged from the inside",
    ],
    lighting:
      "neon practicals as key, magenta and cyan colour separation, wet specular highlights, warm interior spill",
    camera:
      "handheld eye-level medium shot from inside the booth, 28mm, natural bokeh from the street beyond",
    artDirection:
      "Neo-Tokyo cyberpunk realism, dense but legible set dressing, high colour contrast, cinematic anamorphic feel",
    references: [
      "Blade Runner 2049 street level",
      "Ghost in the Shell markets",
      "Wong Kar-wai neon interiors",
    ],
    negativePromptSeed:
      "daylight, rural setting, empty room, washed-out colour, sterile studio background",
    copyTone: "communal, warm, in-jokey — the group chat made physical",
    affinity: {
      "Ultra-Bullish": 0.7,
      "Cautious Bull": 0.9,
      "Crab/Consolidation": 0.6,
      "Bear Relief": 0.65,
      Capitulation: 0.35,
    },
  },
  {
    id: "astro-explorer",
    name: "The Solitary Astro-Explorer",
    shortName: "Astro-Explorer",
    glyph: "🛰️",
    vibe: "Deep space observatory, sunrise over an alien planet ring, astronaut sitting on the ledge of a station sipping coffee, quiet resilience.",
    visualAnchors: [
      "an astronaut's boots dangling off a station gantry",
      "a ringed planet catching first light across the viewport",
      "a thermos of coffee steaming impossibly in a pressurised bay",
      "instrument panels glowing amber in an otherwise dark module",
      "the curve of a world far below, terminator line advancing",
    ],
    lighting:
      "hard single-source sunlight against absolute black, deep contrast, warm amber instrument fill",
    camera:
      "wide cinematic shot, subject small against scale, 35mm, slow-drift stillness, subtle lens breathing",
    artDirection:
      "grounded hard-sci-fi realism, practical-looking hardware, muted palette punctuated by one sunrise accent",
    references: [
      "Interstellar restraint",
      "For All Mankind hardware",
      "Chris Foss horizon scale",
    ],
    negativePromptSeed:
      "cartoon aliens, laser battles, busy space opera, garish colour grading",
    copyTone: "patient, resilient, long-horizon — the survivor's calm",
    affinity: {
      "Ultra-Bullish": 0.3,
      "Cautious Bull": 0.45,
      "Crab/Consolidation": 0.65,
      "Bear Relief": 1,
      Capitulation: 0.95,
    },
  },
];

export const ARCHETYPE_IDS = ARCHETYPES.map((a) => a.id);

export function getArchetype(id: string): Archetype | undefined {
  return ARCHETYPES.find((a) => a.id === id);
}

/**
 * The model returns `archetype` as a display name, not an id — resolve against
 * id, full name, and short name so the UI can always find the right card style.
 */
export function resolveArchetype(label: string): Archetype | undefined {
  const needle = label.trim().toLowerCase();
  return (
    ARCHETYPES.find(
      (a) =>
        a.id === needle ||
        a.name.toLowerCase() === needle ||
        a.shortName.toLowerCase() === needle,
    ) ??
    ARCHETYPES.find(
      (a) =>
        needle.includes(a.shortName.toLowerCase()) ||
        needle.includes(a.id.replace(/-/g, " ")),
    )
  );
}

/* -------------------------------------------------------------------------- */
/*  CT lexicon + pop culture matrix                                            */
/* -------------------------------------------------------------------------- */

export const CT_LEXICON = [
  "Chads",
  "Giga-brains",
  "Doomers",
  "Buidl",
  "Up-only",
  "Retardio / absurdist humor",
  "Touch grass",
  "Neo-Tokyo coffee vibes",
  "High-beta degeneracy",
  "Diamond hands",
  "Digital nomads in Bali",
  "Ser",
  "Few understand",
  "Exit liquidity",
  "Wagmi / ngmi",
  "Probably nothing",
  "Anon",
  "Cope",
  "Size matters",
  "Wen",
];

export const POP_CULTURE_MATRIX = [
  "90s anime (Cowboy Bebop, Akira, Ghibli)",
  "Cyberpunk / Solarpunk",
  "80s Wall Street",
  "Indie game aesthetics",
  "Liminal spaces",
  "Wes Anderson symmetry",
  "VHS / CRT nostalgia core",
  "Brutalist architecture photography",
  "Renaissance altarpiece parody",
  "Hard sci-fi mission control",
];

export const MACRO_NARRATIVE_POOL = [
  "BTC dominance shift",
  "Spot ETF flows",
  "Altseason rotation",
  "Liquidity expansion",
  "Federal Reserve rate meta",
  "Stablecoin supply expansion",
  "RWA tokenization entering TradFi",
  "L2 fee wars and chain abstraction",
  "AI agents trading autonomously",
  "Prediction markets eating attention",
  "Memecoin fatigue vs. utility rotation",
  "Sovereign accumulation rumors",
];

export const TECHNICAL_CONDITION_POOL: Record<
  "Bullish" | "Bearish" | "Sideways",
  string[]
> = {
  Bullish: [
    "Consolidating at ATH resistance",
    "Weekly close above prior range high",
    "Funding rates rising but not yet euphoric",
    "Open interest expanding into strength",
    "Golden cross printing on the daily",
  ],
  Bearish: [
    "Losing the 200D on volume",
    "Lower highs into declining support",
    "Funding rates negative / short squeeze primed",
    "Cascading liquidations through the order book",
    "Capitulation wick into prior demand",
  ],
  Sideways: [
    "Oversold bounce on the 4H",
    "Compressing inside a multi-week range",
    "Volume drying up at the mid-range",
    "Bollinger bands pinched to a coil",
    "Perp basis flat, spot leading nothing",
  ],
};

/* -------------------------------------------------------------------------- */
/*  Emotional tone mapping                                                     */
/* -------------------------------------------------------------------------- */

export type EmotionalTone = FearGreed["emotionalTone"];

const TONE_BANDS: { max: number; tone: EmotionalTone; label: string }[] = [
  { max: 15, tone: "Despair", label: "Extreme Fear" },
  { max: 35, tone: "Cautious Disbelief", label: "Fear" },
  { max: 55, tone: "Hope", label: "Neutral" },
  { max: 78, tone: "Pure Euphoria", label: "Greed" },
  { max: 100, tone: "Overleveraged Delusion", label: "Extreme Greed" },
];

export function toneForScore(score: number): {
  tone: EmotionalTone;
  label: string;
} {
  const band = TONE_BANDS.find((b) => score <= b.max) ?? TONE_BANDS[TONE_BANDS.length - 1];
  return { tone: band.tone, label: band.label };
}

/**
 * Weighted archetype selection: affinity for the current regime, biased away
 * from repeats until every archetype has had a turn.
 */
export function planArchetypeRotation(
  count: number,
  regime: MarketRegime,
  allowed: string[] = ARCHETYPE_IDS,
  rand: () => number = Math.random,
): Archetype[] {
  const pool = ARCHETYPES.filter((a) => allowed.includes(a.id));
  if (pool.length === 0) return [];

  const plan: Archetype[] = [];
  let remaining = [...pool];

  while (plan.length < count) {
    if (remaining.length === 0) remaining = [...pool];

    const weights = remaining.map((a) => Math.max(a.affinity[regime], 0.05));
    const total = weights.reduce((sum, w) => sum + w, 0);
    let roll = rand() * total;
    let picked = remaining.length - 1;
    for (let i = 0; i < remaining.length; i += 1) {
      roll -= weights[i];
      if (roll <= 0) {
        picked = i;
        break;
      }
    }

    plan.push(remaining[picked]);
    remaining.splice(picked, 1);
  }

  return plan;
}
