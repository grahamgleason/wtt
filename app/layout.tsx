import type { Metadata } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: "PulseGM — sentiment-driven GM concept engine",
  description:
    "Turns live crypto sentiment, market temperature, and CT meta into batch-generated GM visual concepts and viral posts.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className="min-h-screen antialiased">
        <div className="relative z-10">{children}</div>
      </body>
    </html>
  );
}
