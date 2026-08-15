import {
  MACRO_NARRATIVE_POOL,
  TECHNICAL_CONDITION_POOL,
  CT_LEXICON,
  POP_CULTURE_MATRIX,
  toneForScore,
} from "./narrative-matrix";
import type {
  CTMeta,
  FearGreed,
  MarketRegime,
  MarketTemperature,
  SentimentSnapshot,
} from "./schemas";

const FEAR_GREED_URL = "https://api.alternative.me/fng/?limit=1";
const CG_GLOBAL_URL = "https://api.coingecko.com/api/v3/global";
const CG_PRICE_URL =
  "https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum&vs_currencies=usd&include_24hr_change=true";

const FETCH_TIMEOUT_MS = 6_000;

/* -------------------------------------------------------------------------- */
/*  Deterministic RNG — a given day simulates the same climate every time      */
/* -------------------------------------------------------------------------- */

export function seedFromString(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickN<T>(items: readonly T[], n: number, rand: () => number): T[] {
  const pool = [...items];
  const out: T[] = [];
  while (out.length < Math.min(n, items.length)) {
    const i = Math.floor(rand() * pool.length);
    out.push(pool.splice(i, 1)[0]);
  }
  return out;
}

async function fetchJson<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: { accept: "application/json" },
      // Feeds move slowly; a short revalidate window keeps the dashboard snappy.
      next: { revalidate: 300 },
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

/* -------------------------------------------------------------------------- */
/*  Crypto Fear & Greed Index                                                  */
/* -------------------------------------------------------------------------- */

interface FngResponse {
  data?: { value?: string; value_classification?: string }[];
}

export async function fetchFearGreed(
  rand: () => number,
): Promise<{ value: FearGreed; source: "live" | "simulated" }> {
  const json = await fetchJson<FngResponse>(FEAR_GREED_URL);
  const raw = json?.data?.[0]?.value;
  const parsed = raw === undefined ? Number.NaN : Number.parseInt(raw, 10);

  if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 100) {
    const { tone, label } = toneForScore(parsed);
    return {
      source: "live",
      value: {
        value: parsed,
        classification: json?.data?.[0]?.value_classification ?? label,
        emotionalTone: tone,
      },
    };
  }

  const simulated = Math.round(12 + rand() * 76);
  const { tone, label } = toneForScore(simulated);
  return {
    source: "simulated",
    value: { value: simulated, classification: label, emotionalTone: tone },
  };
}

/* -------------------------------------------------------------------------- */
/*  TradingView-style market temperature                                       */
/* -------------------------------------------------------------------------- */

interface CgGlobalResponse {
  data?: {
    market_cap_percentage?: Record<string, number>;
    market_cap_change_percentage_24h_usd?: number;
  };
}

interface CgPriceResponse {
  bitcoin?: { usd_24h_change?: number };
  ethereum?: { usd_24h_change?: number };
}

/**
 * Blends the Fear & Greed reading with 24h price action into one of the five
 * regimes the batch schema recognises. Price action dominates when it is
 * decisive; sentiment breaks ties in the flat middle.
 */
export function deriveMarketRegime(
  fearGreedValue: number,
  btcChange24h: number | null,
): MarketRegime {
  const move = btcChange24h ?? 0;

  if (move >= 6 && fearGreedValue >= 65) return "Ultra-Bullish";
  if (move <= -9 || (move <= -5 && fearGreedValue <= 20)) return "Capitulation";
  if (move <= -2.5) return fearGreedValue <= 30 ? "Capitulation" : "Bear Relief";
  if (move >= 2.5) return fearGreedValue >= 70 ? "Ultra-Bullish" : "Cautious Bull";

  // Flat tape — let sentiment decide.
  if (fearGreedValue >= 78) return "Ultra-Bullish";
  if (fearGreedValue >= 58) return "Cautious Bull";
  if (fearGreedValue <= 20) return "Capitulation";
  if (fearGreedValue <= 35) return "Bear Relief";
  return "Crab/Consolidation";
}

function directionalRegime(
  btcChange24h: number | null,
  fearGreedValue: number,
): MarketTemperature["regime"] {
  const move = btcChange24h ?? 0;
  if (move >= 2) return "Bullish";
  if (move <= -2) return "Bearish";
  if (move === 0) {
    if (fearGreedValue >= 65) return "Bullish";
    if (fearGreedValue <= 30) return "Bearish";
  }
  return "Sideways";
}

export async function fetchMarketTemperature(
  fearGreedValue: number,
  rand: () => number,
): Promise<{ value: MarketTemperature; source: "live" | "simulated" }> {
  const [global, prices] = await Promise.all([
    fetchJson<CgGlobalResponse>(CG_GLOBAL_URL),
    fetchJson<CgPriceResponse>(CG_PRICE_URL),
  ]);

  const btcChange = prices?.bitcoin?.usd_24h_change ?? null;
  const ethChange = prices?.ethereum?.usd_24h_change ?? null;
  const dominance = global?.data?.market_cap_percentage?.btc ?? null;
  const totalCapChange =
    global?.data?.market_cap_change_percentage_24h_usd ?? null;
  const live = btcChange !== null || dominance !== null;

  // Simulate anything the feeds didn't give us, deterministically for the day.
  const btc = btcChange ?? Number(((rand() - 0.45) * 14).toFixed(2));
  const eth = ethChange ?? Number((btc * (0.7 + rand() * 0.9)).toFixed(2));
  const dom = dominance ?? Number((48 + rand() * 12).toFixed(2));
  const totalCap = totalCapChange ?? Number((btc * 0.85).toFixed(2));

  const regime = directionalRegime(btc, fearGreedValue);
  const marketRegime = deriveMarketRegime(fearGreedValue, btc);

  const macroNarratives = pickN(MACRO_NARRATIVE_POOL, 4, rand);
  if (dom >= 56 && !macroNarratives.includes("BTC dominance shift")) {
    macroNarratives[0] = "BTC dominance squeezing alts";
  } else if (dom <= 48) {
    macroNarratives[0] = "Altseason rotation as dominance bleeds";
  }

  const technicalConditions = pickN(TECHNICAL_CONDITION_POOL[regime], 3, rand);

  return {
    source: live ? "live" : "simulated",
    value: {
      regime,
      marketRegime,
      macroNarratives,
      technicalConditions,
      btcDominance: Number(dom.toFixed(2)),
      btcChange24h: Number(btc.toFixed(2)),
      ethChange24h: Number(eth.toFixed(2)),
      totalMarketCapChange24h: Number(totalCap.toFixed(2)),
    },
  };
}

/* -------------------------------------------------------------------------- */
/*  CT meta + pop culture                                                      */
/* -------------------------------------------------------------------------- */

const MEME_POOL_BY_REGIME: Record<MarketRegime, string[]> = {
  "Ultra-Bullish": [
    "up only",
    "few understand this",
    "wagmi",
    "chart looks like a staircase to god",
    "everyone's a genius",
  ],
  "Cautious Bull": [
    "gm gm",
    "still early",
    "don't fumble the bag",
    "quietly accumulating",
    "buidl szn",
  ],
  "Crab/Consolidation": [
    "crab market claims another",
    "touch grass",
    "probably nothing",
    "wen",
    "range-bound purgatory",
  ],
  "Bear Relief": [
    "dead cat or the bottom",
    "cope harder",
    "we're so back (allegedly)",
    "sell the rip",
    "diamond hands testing",
  ],
  Capitulation: [
    "exit liquidity",
    "ngmi",
    "capitulation candle",
    "everyone is a long-term investor now",
    "down bad but present",
  ],
};

export function buildCTMeta(regime: MarketRegime, rand: () => number): CTMeta {
  return {
    lexicon: pickN(CT_LEXICON, 8, rand),
    popCultureCrossovers: pickN(POP_CULTURE_MATRIX, 5, rand),
    activeMemes: pickN(MEME_POOL_BY_REGIME[regime], 4, rand),
  };
}

/* -------------------------------------------------------------------------- */
/*  Snapshot assembly                                                          */
/* -------------------------------------------------------------------------- */

function buildPrimaryNarrative(
  temp: MarketTemperature,
  fg: FearGreed,
): string {
  const macro = temp.macroNarratives[0] ?? "Liquidity expansion";
  const technical = temp.technicalConditions[0] ?? "Range-bound";
  const move =
    temp.btcChange24h === null
      ? ""
      : ` BTC ${temp.btcChange24h >= 0 ? "+" : ""}${temp.btcChange24h}% on the day.`;
  return `${macro} against a ${temp.regime.toLowerCase()} tape — ${technical.toLowerCase()}, with the crowd reading ${fg.classification.toLowerCase()} at ${fg.value}.${move}`;
}

export interface SnapshotOptions {
  /** Override the simulation seed — useful for tests and reproducible demos. */
  seed?: string;
  /** Skip network calls entirely and simulate the whole climate. */
  offline?: boolean;
}

export async function getSentimentSnapshot(
  options: SnapshotOptions = {},
): Promise<SentimentSnapshot> {
  const now = new Date();
  const seed = options.seed ?? now.toISOString().slice(0, 10);
  const rand = mulberry32(seedFromString(seed));

  const fearGreed = options.offline
    ? (() => {
        const simulated = Math.round(12 + rand() * 76);
        const { tone, label } = toneForScore(simulated);
        return {
          source: "simulated" as const,
          value: {
            value: simulated,
            classification: label,
            emotionalTone: tone,
          },
        };
      })()
    : await fetchFearGreed(rand);

  const marketTemperature = options.offline
    ? {
        source: "simulated" as const,
        value: await simulateTemperature(fearGreed.value.value, rand),
      }
    : await fetchMarketTemperature(fearGreed.value.value, rand);

  const ctMeta = buildCTMeta(marketTemperature.value.marketRegime, rand);

  return {
    capturedAt: now.toISOString(),
    sources: {
      fearGreed: fearGreed.source,
      marketTemperature: marketTemperature.source,
    },
    fearGreed: fearGreed.value,
    marketTemperature: marketTemperature.value,
    ctMeta,
    primaryNarrative: buildPrimaryNarrative(
      marketTemperature.value,
      fearGreed.value,
    ),
    dominantEmotion: fearGreed.value.emotionalTone,
  };
}

async function simulateTemperature(
  fearGreedValue: number,
  rand: () => number,
): Promise<MarketTemperature> {
  const btc = Number(((rand() - 0.45) * 14).toFixed(2));
  const eth = Number((btc * (0.7 + rand() * 0.9)).toFixed(2));
  const regime = directionalRegime(btc, fearGreedValue);
  return {
    regime,
    marketRegime: deriveMarketRegime(fearGreedValue, btc),
    macroNarratives: pickN(MACRO_NARRATIVE_POOL, 4, rand),
    technicalConditions: pickN(TECHNICAL_CONDITION_POOL[regime], 3, rand),
    btcDominance: Number((48 + rand() * 12).toFixed(2)),
    btcChange24h: btc,
    ethChange24h: eth,
    totalMarketCapChange24h: Number((btc * 0.85).toFixed(2)),
  };
}
