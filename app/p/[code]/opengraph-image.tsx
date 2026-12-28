import { ImageResponse } from "next/og";
import { EMOTION } from "@/lib/emotions";
import { decodePostcard } from "@/lib/postcard";

/** 엽서 공유 그림: 그날 감정 색이 번진 우표와 소인 */
export const alt = "Daily Hue 우표 엽서";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OgImage({ params }: { params: Promise<{ code: string }> }) {
  const card = decodePostcard((await params).code);
  const c = card ? EMOTION[card.e].color : "#ddd6f5";
  const date = card ? card.d.replace(/-/g, ".") : "";
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#f5f3f7" }}>
        <div style={{ width: 1000, height: 500, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 70px", background: "#fffdf8", borderRadius: 18, border: "2px solid #ece6dc", boxShadow: "0 30px 60px -30px rgba(70,55,90,0.4)" }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 30, color: "#8a85a0" }}>A postcard from</div>
            <div style={{ fontSize: 80, fontWeight: 800, color: "#b8a3ee", letterSpacing: 2 }}>Daily Hue</div>
            <div style={{ fontSize: 34, color: "#3a3550", marginTop: 14 }}>{date}</div>
          </div>
          <div style={{ width: 270, height: 360, display: "flex", padding: 18, background: "#fffdf8", border: "6px dashed #e4dcf2", borderRadius: 10 }}>
            <div style={{ flex: 1, borderRadius: 16, display: "flex", background: `radial-gradient(circle at 35% 30%, #ffffff 0%, rgba(255,255,255,0) 55%), ${c}` }} />
          </div>
        </div>
      </div>
    ),
    size,
  );
}
