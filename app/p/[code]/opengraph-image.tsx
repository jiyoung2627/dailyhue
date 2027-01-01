import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ACTIVITY } from "@/lib/activities";
import { EMOTION } from "@/lib/emotions";
import { decodePostcard } from "@/lib/postcard";

/**
 * 엽서 공유 그림: 카카오톡·메신저에 엽서 링크를 붙이면 뜨는 미리 보기.
 * 그날 감정 색 위에 해 본 처방의 색이 번진 우표, 날짜 소인, 전하는 말, 오늘의 음악을 그 엽서 내용 그대로 그린다.
 * 한글은 assets/fonts 의 Pretendard 부분 글꼴로 쓴다 (기본 글꼴엔 한글이 없다).
 */
export const alt = "Daily Hue 우표 엽서";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// 처방 색 방울을 놓을 자리 (우표 안, 백분율)
const SPOTS = [
  [30, 34],
  [70, 58],
  [40, 76],
  [66, 24],
];

export default async function OgImage({ params }: { params: Promise<{ code: string }> }) {
  const card = decodePostcard((await params).code);
  const font = await readFile(join(process.cwd(), "assets/fonts/Pretendard-Bold-sub.otf"));
  const emo = card ? EMOTION[card.e] : null;
  const base = emo?.color ?? "#ddd6f5";
  const acts = (card?.a ?? []).map((id) => ACTIVITY[id]).filter(Boolean);
  const [y, m, d] = card ? card.d.split("-").map(Number) : [0, 0, 0];
  const blobs = acts.map((a, i) => `radial-gradient(circle at ${SPOTS[i % 4][0]}% ${SPOTS[i % 4][1]}%, ${a.color} 0%, ${a.color}cc 16%, rgba(255,255,255,0) 42%)`);
  const paint = [...blobs, `radial-gradient(circle at 35% 28%, #ffffff 0%, rgba(255,255,255,0) 50%)`, base].join(", ");
  const msg = card?.t?.slice(0, 40);
  const song = card?.s ? `${card.s.ti ? `${card.s.ti} - ` : ""}${card.s.ar}` : null;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#efedf2", fontFamily: "Pretendard" }}>
        <div style={{ width: 1100, height: 540, display: "flex", alignItems: "center", padding: "0 64px", background: "#fffdf8", borderRadius: 6, boxShadow: "0 30px 60px -30px rgba(70,55,90,0.45)" }}>
          {/* 우표: 톱니 테두리 대신 점선 종이 + 감정 색 위에 번진 처방 색 */}
          <div style={{ width: 300, height: 380, display: "flex", padding: 16, background: "#ffffff", border: "6px dashed #e6dfd2", flexShrink: 0 }}>
            <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "flex-end", padding: 18, backgroundImage: paint }}>
              <div style={{ fontSize: 30, color: "#2e2a40" }}>{emo?.label ?? ""}</div>
              <div style={{ fontSize: 20, color: "#2e2a40", opacity: 0.75 }}>{card ? `${y}. ${m}. ${d}.` : ""}</div>
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", marginLeft: 60, flex: 1 }}>
            <div style={{ fontSize: 26, color: "#8a85a0" }}>Daily Hue 우표 엽서</div>
            <div style={{ fontSize: 50, color: "#2a2740", marginTop: 10, lineHeight: 1.25 }}>{card ? `${m}월 ${d}일의 우표가 도착했어요` : "엽서를 열 수 없어요"}</div>
            {acts.length > 0 && (
              <div style={{ fontSize: 26, color: "#5d5874", marginTop: 22, display: "flex", flexWrap: "wrap" }}>
                {`오늘 한 일: ${acts.map((a) => a.title).join(", ")}`}
              </div>
            )}
            {msg && <div style={{ fontSize: 30, color: "#2a2740", marginTop: 20 }}>{`“${msg}”`}</div>}
            {song && <div style={{ fontSize: 24, color: "#7d7895", marginTop: 20 }}>{`♪ ${song}`}</div>}
          </div>
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: "Pretendard", data: font, weight: 700, style: "normal" }] },
  );
}
