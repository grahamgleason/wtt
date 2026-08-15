# PulseGM

An engine that reads the live crypto climate — Fear & Greed, market temperature, CT meta — and turns it into batch-generated "Good Morning" visual concepts and ready-to-post Crypto Twitter copy.

Every batch comes out as one strictly-typed object: market context, plus N concepts each carrying a scene breakdown, a Flux.1 prompt, a Midjourney v6 prompt, a negative prompt, the CT post copy, and an honest viral-potential score.

## Running it

```bash
npm install
cp .env.example .env.local   # optional — see below
npm run dev                  # http://localhost:3000
```

**It works with no API key.** Without `ANTHROPIC_API_KEY` the generator falls back to a deterministic local composer that builds a schema-valid batch out of the narrative matrix and the live snapshot. Set the key to get Claude-authored concepts.

```bash
ANTHROPIC_API_KEY=sk-ant-...   # enables the Claude path
PULSEGM_MODEL=claude-opus-5    # optional override
PULSEGM_EFFORT=high            # low | medium | high | xhigh | max
```

## How it works

```
lib/sentiment-engine.ts   live feeds -> SentimentSnapshot
        |
lib/narrative-matrix.ts   6 archetypes, weighted by market regime -> rotation plan
        |
lib/prompt.ts             cached system prompt + per-batch user turn
        |
lib/generator.ts          Claude (structured outputs)  ─┬─> BatchOutput
lib/offline-composer.ts   deterministic fallback       ─┘
        |
lib/exporters.ts          JSON / CSV / Markdown / prompts / thread
lib/image-bridge.ts       Replicate | Fal | webhook | dry-run
```

### Sentiment ingestion

`lib/sentiment-engine.ts` pulls two public feeds, no keys required:

- **Crypto Fear & Greed Index** (alternative.me) → 0–100 gauge, mapped to one of five emotional tones: *Despair, Cautious Disbelief, Hope, Pure Euphoria, Overleveraged Delusion*.
- **Market temperature** (CoinGecko global + simple price) → BTC/ETH 24h moves, BTC dominance, total-cap change.

Those blend into a directional read (Bullish / Bearish / Sideways) and one of the five batch regimes the schema recognises (`Ultra-Bullish` → `Capitulation`). Macro narratives and technical conditions are drawn from curated pools, biased by the live numbers.

Every feed degrades gracefully. If a request fails or times out, that slice is simulated from a seed derived from the date, so the same day always simulates the same climate. The UI shows an `n/2 live feeds` badge so you always know what's real.

### The Creative Narrative Matrix

Six archetypes, each with visual anchors, lighting, camera, art direction, references, a negative-prompt seed, a copy tone, and an **affinity score per market regime**:

| Archetype | Peaks on |
|---|---|
| 🌿 Solarpunk / Optimistic Horizon | Ultra-Bullish |
| 📺 90s Retro-Anime Trading Den | Crab / Consolidation |
| 🖼️ Absurdist / Memetic High-Art | Ultra-Bullish, Crab |
| 🗿 Minimalist Solitude / Grindset Monolith | Crab / Consolidation |
| 🍵 Cyber-Diner / Neo-Tokyo Breakfast | Cautious Bull |
| 🛰️ Solitary Astro-Explorer | Bear Relief, Capitulation |

`planArchetypeRotation()` does weighted selection against the day's regime, without replacement until the pool is exhausted — so a capitulation morning doesn't return six solarpunk utopias, and a six-concept batch never repeats an archetype.

### Generation

`lib/generator.ts` calls Claude with **structured outputs** (`output_config.format` from a Zod schema) and adaptive thinking, streaming so long batches don't hit request timeouts. The narrative matrix lives in a cached system prompt; only the snapshot and steer vary per request.

The response is re-validated against `BatchOutputSchema` server-side, then normalized for the things a schema can't express: unique ids, hashtags that actually start with `#`, and Midjourney prompts carrying `--ar` / `--v 6.1` / `--style raw`.

Any failure — no key, a refusal, a `max_tokens` truncation, a schema mismatch — falls through to the local composer with the reason surfaced in the UI. The pipeline never dead-ends.

### Collision ledger

Titles from every batch in the session accumulate into a ledger that's fed back into the next prompt as a do-not-repeat list. Toggleable in the control deck.

## API

| Route | Method | Purpose |
|---|---|---|
| `/api/sentiment` | `GET` | Current `SentimentSnapshot`. `?offline=1` to simulate, `?seed=` to pin. |
| `/api/generate-batch` | `POST` | `GenerateBatchRequest` → `{ snapshot, batch, engine, model, archetypePlan, warning?, usage? }` |
| `/api/export` | `POST` | `{ format, batch }` → downloadable file |
| `/api/render-image` | `GET`/`POST` | Provider probe / dispatch a prompt to the image bridge |

```bash
curl -s localhost:3000/api/sentiment | jq .

curl -s -X POST localhost:3000/api/generate-batch \
  -H 'content-type: application/json' \
  -d '{"count":6,"aspectRatio":"16:9","steer":"lean absurdist today"}' | jq '.batch.posts[0]'
```

## Export formats

`json` (the raw batch), `csv` (one row per concept, spreadsheet-ready), `markdown` (a readable brief), `prompts` (renderer-ready prompt blocks, nothing else), `thread` (numbered and ready to paste into a scheduler).

## Image generation bridge

`/api/render-image` hands a prompt to whichever renderer is configured. All adapters return the same shape, so the UI doesn't care which one is live.

```bash
IMAGE_PROVIDER=replicate         # Flux.1-dev via Replicate
REPLICATE_API_TOKEN=...

IMAGE_PROVIDER=fal               # Flux.1-dev via Fal.ai
FAL_KEY=...

IMAGE_PROVIDER=webhook           # your own wrapper (Midjourney bridge, ComfyUI, …)
IMAGE_WEBHOOK_URL=https://...
IMAGE_WEBHOOK_SECRET=...
```

With `IMAGE_PROVIDER=none` (the default) the route returns a **dry-run** payload showing exactly what would be dispatched — useful for wiring up a new provider without burning credits.

## Schema

`lib/schemas.ts` is the single source of truth. `BatchOutputSchema` is what the model is constrained to, what the API validates, what the UI types against, and what the exporters read.

```ts
BatchOutputSchema = {
  marketContext: { sentimentScore, marketRegime, primaryNarrative, dominantEmotion },
  posts: [{
    id, archetype, title,
    visualSceneDescription,
    imagePrompt: { fluxPrompt, midjourneyPrompt, negativePrompt },
    ctPostCopy: { hook, body, callToActionOrVibeCheck, suggestedHashtags },
    viralPotentialScore,
  }]
}
```

## Prior work in this repo

`gm-concepts/` holds a hand-assembled concept batch from before this pipeline existed. It's left as-is; its titles are a reasonable seed for the collision ledger if you want continuity across the two eras.
