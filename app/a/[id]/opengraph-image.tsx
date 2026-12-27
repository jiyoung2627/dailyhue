import { ImageResponse } from "next/og";
import { ACTIVITY } from "@/lib/activities";

/** 처방마다 공유 그림: 그 처방 색의 물감이 번진 우표 */
export const alt = "Daily Hue 처방";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OgImage({ params }: { params: Promise<{ id: string }> }) {
  const a = ACTIVITY[(await params).id];
  const c = a?.color ?? "#ddd6f5";
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#f4f3f8", gap: 60 }}>
        <div style={{ width: 300, height: 400, display: "flex", padding: 22, background: "#fffdf8", borderRadius: 12, boxShadow: "0 30px 60px -30px rgba(110,90,160,0.5)", border: "6px dashed #e4dcf2" }}>
          <div style={{ flex: 1, borderRadius: 18, display: "flex", background: `radial-gradient(circle at 35% 30%, #ffffff 0%, rgba(255,255,255,0) 50%), ${c}` }} />
        </div>
        <div style={{ display: "flex", flexDirection: "column", maxWidth: 620 }}>
          <div style={{ fontSize: 64, fontWeight: 800, color: "#b8a3ee", letterSpacing: 2 }}>Daily Hue</div>
          <div style={{ fontSize: 30, color: "#3a3550", marginTop: 18 }}>{`Prescription · ${a?.categoryKey ?? ""}`}</div>
          <div style={{ fontSize: 24, color: "#8a85a0", marginTop: 22 }}>Data: GenRank.com API</div>
        </div>
      </div>
    ),
    size,
  );
}
