import { ImageResponse } from "next/og";

// Default share image (Open Graph / Twitter) for every page.
export const alt = "Estante Musical · Partituras da orquestra e do louvor";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  const rows = [
    ["Hino 15 · Castelo Forte", "Violino 2", true],
    ["Hino 15 · Castelo Forte", "Grade completa", false],
    ["Hino 150 · Gloriosa Esperança", "Violino 2", false],
  ] as const;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "linear-gradient(135deg, #1e1b4b 0%, #4338ca 60%, #6366f1 100%)", color: "white", padding: 72, fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: 620 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 72, height: 72, borderRadius: 18, background: "white" }}>
              <svg width="40" height="40" viewBox="0 0 24 24" fill="#4f46e5"><path d="M9 3v10.55A4 4 0 1 0 11 17V7h6V3H9z" /></svg>
            </div>
            <div style={{ fontSize: 40, fontWeight: 700 }}>Estante Musical</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 64, fontWeight: 800, lineHeight: 1.1 }}>Todas as partituras da sua igreja, na estante certa.</div>
            <div style={{ fontSize: 28, marginTop: 24, color: "#c7d2fe" }}>Para orquestras e grupos de louvor</div>
          </div>
          <div style={{ fontSize: 26, color: "#e0e7ff" }}>estantemusical.com</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", marginLeft: 48, flex: 1 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 14, background: "white", borderRadius: 24, padding: 28, color: "#0f172a", boxShadow: "0 20px 60px rgba(0,0,0,.3)" }}>
            <div style={{ display: "flex", border: "2px solid #cbd5e1", borderRadius: 12, padding: "10px 16px", fontSize: 22, color: "#475569" }}>castelo forte</div>
            {rows.map(([title, part, hit], i) => (
              <div key={i} style={{ display: "flex", flexDirection: "column", borderRadius: 12, padding: "10px 16px", border: hit ? "2px solid #a5b4fc" : "2px solid #e2e8f0", background: hit ? "#eef2ff" : "white" }}>
                <div style={{ fontSize: 20 }}>{title}</div>
                <div style={{ fontSize: 18, color: hit ? "#4338ca" : "#64748b" }}>{part}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    ),
    size,
  );
}
