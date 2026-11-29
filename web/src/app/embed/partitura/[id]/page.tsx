"use client";
import { use } from "react";
import ScoreView from "@/components/ScoreView";

// Usado pelo app mobile dentro de uma WebView. O token chega por window.__API_TOKEN.
export default function EmbedScore({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <div className="p-1"><ScoreView scoreId={id} embedded /></div>;
}
