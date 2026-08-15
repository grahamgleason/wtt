import { PulseGMApp } from "@/components/pulse-gm-app";
import { hasApiKey } from "@/lib/generator";

export const dynamic = "force-dynamic";

export default function Page() {
  // Read on the server so the key itself never reaches the client bundle.
  return <PulseGMApp hasApiKey={hasApiKey()} />;
}
