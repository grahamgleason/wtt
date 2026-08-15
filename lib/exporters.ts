import type { BatchOutput, GMPost } from "./schemas";

export type ExportFormat = "json" | "csv" | "markdown" | "prompts" | "thread";

export interface ExportPayload {
  body: string;
  contentType: string;
  filename: string;
}

function csvCell(value: unknown): string {
  const s = String(value ?? "");
  return `"${s.replace(/"/g, '""')}"`;
}

function fullPostText(post: GMPost): string {
  return [
    post.ctPostCopy.hook,
    "",
    post.ctPostCopy.body,
    "",
    post.ctPostCopy.callToActionOrVibeCheck,
    "",
    post.ctPostCopy.suggestedHashtags.join(" "),
  ].join("\n");
}

export function exportBatch(
  batch: BatchOutput,
  format: ExportFormat,
): ExportPayload {
  const stamp = new Date().toISOString().slice(0, 10);
  const base = `pulsegm-${stamp}`;

  switch (format) {
    case "json":
      return {
        body: JSON.stringify(batch, null, 2),
        contentType: "application/json; charset=utf-8",
        filename: `${base}.json`,
      };

    case "csv": {
      const header = [
        "id",
        "archetype",
        "title",
        "viralPotentialScore",
        "hook",
        "body",
        "callToActionOrVibeCheck",
        "hashtags",
        "fluxPrompt",
        "midjourneyPrompt",
        "negativePrompt",
        "visualSceneDescription",
      ];
      const rows = batch.posts.map((p) =>
        [
          p.id,
          p.archetype,
          p.title,
          p.viralPotentialScore,
          p.ctPostCopy.hook,
          p.ctPostCopy.body,
          p.ctPostCopy.callToActionOrVibeCheck,
          p.ctPostCopy.suggestedHashtags.join(" "),
          p.imagePrompt.fluxPrompt,
          p.imagePrompt.midjourneyPrompt,
          p.imagePrompt.negativePrompt,
          p.visualSceneDescription,
        ]
          .map(csvCell)
          .join(","),
      );
      return {
        body: [header.join(","), ...rows].join("\n"),
        contentType: "text/csv; charset=utf-8",
        filename: `${base}.csv`,
      };
    }

    case "markdown": {
      const { marketContext: mc } = batch;
      const lines = [
        `# PulseGM batch — ${stamp}`,
        "",
        `**Regime:** ${mc.marketRegime}  `,
        `**Sentiment:** ${mc.sentimentScore}/100  `,
        `**Dominant emotion:** ${mc.dominantEmotion}  `,
        `**Primary narrative:** ${mc.primaryNarrative}`,
        "",
        "---",
        "",
      ];

      for (const p of batch.posts) {
        lines.push(
          `## ${p.title}`,
          "",
          `*${p.archetype}* · viral potential **${p.viralPotentialScore}/10**`,
          "",
          "### Scene",
          p.visualSceneDescription,
          "",
          "### CT post",
          "```",
          fullPostText(p),
          "```",
          "",
          "### Flux prompt",
          "```",
          p.imagePrompt.fluxPrompt,
          "```",
          "",
          "### Midjourney prompt",
          "```",
          p.imagePrompt.midjourneyPrompt,
          "```",
          "",
          "### Negative prompt",
          "```",
          p.imagePrompt.negativePrompt,
          "```",
          "",
          "---",
          "",
        );
      }

      return {
        body: lines.join("\n"),
        contentType: "text/markdown; charset=utf-8",
        filename: `${base}.md`,
      };
    }

    case "prompts": {
      // Renderer-ready: one prompt block per concept, nothing else.
      const body = batch.posts
        .map((p) =>
          [
            `# ${p.id} — ${p.title}`,
            `FLUX: ${p.imagePrompt.fluxPrompt}`,
            `MJ: ${p.imagePrompt.midjourneyPrompt}`,
            `NEG: ${p.imagePrompt.negativePrompt}`,
          ].join("\n"),
        )
        .join("\n\n");
      return {
        body,
        contentType: "text/plain; charset=utf-8",
        filename: `${base}-prompts.txt`,
      };
    }

    case "thread": {
      // Ready to paste into a scheduler: numbered, hashtags intact.
      const body = batch.posts
        .map((p, i) => `${i + 1}/${batch.posts.length}\n${fullPostText(p)}`)
        .join("\n\n———\n\n");
      return {
        body,
        contentType: "text/plain; charset=utf-8",
        filename: `${base}-thread.txt`,
      };
    }
  }
}
