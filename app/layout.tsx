import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "StreamPilot — Reasoning Observatory for AI Agents",
  description:
    "Watch AI think step-by-step, see its reasoning, correct its trajectory mid-flight. Live preview, voice input, and structured reasoning trace export for agent evaluation.",
  keywords: [
    "AI",
    "agent evaluation",
    "reasoning transparency",
    "trajectory correction",
    "LLM",
    "streaming",
    "code generation",
    "live preview",
    "voice input",
    "agent debugging",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="bg-surface text-zinc-100 antialiased font-sans min-h-screen">
        {children}
      </body>
    </html>
  );
}
