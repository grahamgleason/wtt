import type { RenderImageRequest } from "./schemas";

/**
 * Image generation bridge.
 *
 * PulseGM's job stops at the prompt; this hands that prompt to whatever
 * renderer the deployment has wired up. Every adapter returns the same shape so
 * the UI doesn't care which one is configured.
 */

export type ImageProvider = "replicate" | "fal" | "webhook" | "none";

export interface RenderResult {
  provider: ImageProvider;
  status: "queued" | "succeeded" | "dry-run" | "failed";
  postId: string;
  /** Provider-side job id, when the provider issues one. */
  jobId?: string;
  /** Populated when the provider returns synchronously. */
  imageUrl?: string;
  /** Where to poll for an async job. */
  pollUrl?: string;
  message?: string;
  /** Exactly what was sent downstream — handy for debugging prompt drift. */
  dispatched: Record<string, unknown>;
}

const ASPECT_TO_DIMENSIONS: Record<
  RenderImageRequest["aspectRatio"],
  { width: number; height: number }
> = {
  "16:9": { width: 1440, height: 810 },
  "1:1": { width: 1024, height: 1024 },
  "9:16": { width: 810, height: 1440 },
};

export function configuredProvider(): ImageProvider {
  const raw = (process.env.IMAGE_PROVIDER ?? "none").toLowerCase();
  if (raw === "replicate" || raw === "fal" || raw === "webhook") return raw;
  return "none";
}

export async function renderImage(
  request: RenderImageRequest,
): Promise<RenderResult> {
  const provider = configuredProvider();
  const dims = ASPECT_TO_DIMENSIONS[request.aspectRatio];

  const dispatched: Record<string, unknown> = {
    prompt: request.prompt,
    negative_prompt: request.negativePrompt,
    engine: request.engine,
    ...dims,
  };

  switch (provider) {
    case "replicate":
      return renderViaReplicate(request, dims, dispatched);
    case "fal":
      return renderViaFal(request, dims, dispatched);
    case "webhook":
      return renderViaWebhook(request, dispatched);
    case "none":
      return {
        provider: "none",
        status: "dry-run",
        postId: request.postId,
        message:
          "No IMAGE_PROVIDER configured. The prompt below is exactly what would be dispatched — copy it into Flux, Midjourney, or set IMAGE_PROVIDER in .env.",
        dispatched,
      };
  }
}

async function renderViaReplicate(
  request: RenderImageRequest,
  dims: { width: number; height: number },
  dispatched: Record<string, unknown>,
): Promise<RenderResult> {
  const token = process.env.REPLICATE_API_TOKEN?.trim();
  if (!token) {
    return failed("replicate", request.postId, "REPLICATE_API_TOKEN is not set", dispatched);
  }

  const model = process.env.REPLICATE_FLUX_MODEL?.trim() || "black-forest-labs/flux-dev";
  const res = await fetch(`https://api.replicate.com/v1/models/${model}/predictions`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      input: {
        prompt: request.prompt,
        aspect_ratio: request.aspectRatio,
        width: dims.width,
        height: dims.height,
        output_format: "png",
      },
    }),
  });

  const json = (await res.json().catch(() => null)) as {
    id?: string;
    urls?: { get?: string };
    output?: string[] | string;
    detail?: string;
  } | null;

  if (!res.ok) {
    return failed(
      "replicate",
      request.postId,
      json?.detail ?? `HTTP ${res.status}`,
      dispatched,
    );
  }

  const output = Array.isArray(json?.output) ? json?.output[0] : json?.output;
  return {
    provider: "replicate",
    status: output ? "succeeded" : "queued",
    postId: request.postId,
    jobId: json?.id,
    imageUrl: output,
    pollUrl: json?.urls?.get,
    dispatched,
  };
}

async function renderViaFal(
  request: RenderImageRequest,
  dims: { width: number; height: number },
  dispatched: Record<string, unknown>,
): Promise<RenderResult> {
  const key = process.env.FAL_KEY?.trim();
  if (!key) {
    return failed("fal", request.postId, "FAL_KEY is not set", dispatched);
  }

  const model = process.env.FAL_FLUX_MODEL?.trim() || "fal-ai/flux/dev";
  const res = await fetch(`https://queue.fal.run/${model}`, {
    method: "POST",
    headers: {
      authorization: `Key ${key}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      prompt: request.prompt,
      image_size: { width: dims.width, height: dims.height },
      num_images: 1,
      enable_safety_checker: true,
    }),
  });

  const json = (await res.json().catch(() => null)) as {
    request_id?: string;
    status_url?: string;
    detail?: string;
  } | null;

  if (!res.ok) {
    return failed("fal", request.postId, json?.detail ?? `HTTP ${res.status}`, dispatched);
  }

  return {
    provider: "fal",
    status: "queued",
    postId: request.postId,
    jobId: json?.request_id,
    pollUrl: json?.status_url,
    dispatched,
  };
}

async function renderViaWebhook(
  request: RenderImageRequest,
  dispatched: Record<string, unknown>,
): Promise<RenderResult> {
  const url = process.env.IMAGE_WEBHOOK_URL?.trim();
  if (!url) {
    return failed("webhook", request.postId, "IMAGE_WEBHOOK_URL is not set", dispatched);
  }

  const secret = process.env.IMAGE_WEBHOOK_SECRET?.trim();
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(secret ? { "x-pulsegm-secret": secret } : {}),
    },
    body: JSON.stringify({ postId: request.postId, ...dispatched }),
  });

  const json = (await res.json().catch(() => ({}))) as {
    id?: string;
    image_url?: string;
    imageUrl?: string;
    poll_url?: string;
    message?: string;
  };

  if (!res.ok) {
    return failed("webhook", request.postId, json.message ?? `HTTP ${res.status}`, dispatched);
  }

  const imageUrl = json.image_url ?? json.imageUrl;
  return {
    provider: "webhook",
    status: imageUrl ? "succeeded" : "queued",
    postId: request.postId,
    jobId: json.id,
    imageUrl,
    pollUrl: json.poll_url,
    message: json.message,
    dispatched,
  };
}

function failed(
  provider: ImageProvider,
  postId: string,
  message: string,
  dispatched: Record<string, unknown>,
): RenderResult {
  return { provider, status: "failed", postId, message, dispatched };
}
