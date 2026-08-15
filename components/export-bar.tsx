"use client";

import * as React from "react";
import {
  Braces,
  Download,
  FileText,
  Loader2,
  Sheet,
  Terminal,
  MessageSquare,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import type { BatchOutput } from "@/lib/schemas";
import type { ExportFormat } from "@/lib/exporters";

const FORMATS: {
  id: ExportFormat;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "json", label: "JSON", icon: Braces },
  { id: "csv", label: "CSV", icon: Sheet },
  { id: "markdown", label: "Markdown", icon: FileText },
  { id: "prompts", label: "Prompts", icon: Terminal },
  { id: "thread", label: "Thread", icon: MessageSquare },
];

export function ExportBar({ batch }: { batch: BatchOutput }) {
  const [pending, setPending] = React.useState<ExportFormat | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const download = async (format: ExportFormat) => {
    setPending(format);
    setError(null);
    try {
      const res = await fetch("/api/export", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ format, batch }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json.error ?? `HTTP ${res.status}`);
      }

      const disposition = res.headers.get("content-disposition") ?? "";
      const match = /filename="([^"]+)"/.exec(disposition);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = match?.[1] ?? `pulsegm.${format}`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "export failed");
    } finally {
      setPending(null);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-muted-foreground flex items-center gap-1.5 text-xs tracking-wide uppercase">
          <Download className="size-3.5" />
          Export
        </span>
        {FORMATS.map(({ id, label, icon: Icon }) => (
          <Button
            key={id}
            variant="outline"
            size="sm"
            onClick={() => download(id)}
            disabled={pending !== null}
          >
            {pending === id ? (
              <Loader2 className="animate-spin" />
            ) : (
              <Icon className="size-3.5" />
            )}
            {label}
          </Button>
        ))}
      </div>
      {error ? (
        <p className="text-destructive text-xs">Export failed: {error}</p>
      ) : null}
    </div>
  );
}
