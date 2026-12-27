import { ImageResponse } from "next/og";

/** 공유 그림: 크림색 우표 안에 물감이 번진 창과 이름 */
export const alt = "Daily Hue — 오늘의 마음에 맞는 처방, 하루의 색이 모여 팔레트로";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OgImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#f4f3f8", gap: 60 }}>
        <div style={{ width: 300, height: 400, display: "flex", padding: 22, background: "#fffdf8", borderRadius: 12, boxShadow: "0 30px 60px -30px rgba(110,90,160,0.5)", border: "6px dashed #e4dcf2" }}>
          <div
            style={{
              flex: 1,
              borderRadius: 18,
              display: "flex",
              background: "radial-gradient(circle at 30% 25%, #ffd0dc 0%, rgba(255,208,220,0) 55%), radial-gradient(circle at 75% 60%, #c6e6ef 0%, rgba(198,230,239,0) 55%), radial-gradient(circle at 40% 85%, #ffe7ad 0%, rgba(255,231,173,0) 50%), #e6e0f7",
            }}
          />
        </div>
        <div style={{ display: "flex", flexDirection: "column", maxWidth: 620 }}>
          <div style={{ fontSize: 84, fontWeight: 800, color: "#b8a3ee", letterSpacing: 2 }}>Daily Hue</div>
          <div style={{ fontSize: 34, color: "#3a3550", marginTop: 16, lineHeight: 1.4 }}>Feel a color. Get three small things to do.</div>
          <div style={{ fontSize: 24, color: "#8a85a0", marginTop: 22 }}>Data: GenRank.com API</div>
        </div>
      </div>
    ),
    size,
  );
}
