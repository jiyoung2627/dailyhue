import type { EmotionId } from "./emotions";

/**
 * 오늘의 음악: 감정마다 어울리는 장르를 정하고, 그 장르에서 AI들이 많이 꼽은 가수를 GenRank.com 데이터로 고른다.
 * GenRank.com에는 노래 제목 데이터가 없어서 가수를 추천한다 (노래 제목을 지어내지 않는다).
 */
export const MUSIC: Record<EmotionId, { key: string; genre: string; name: string }> = {
  joy: { key: "content-music-kpop", genre: "K-Pop", name: "K-Pop" },
  flutter: { key: "content-music-pop", genre: "팝", name: "팝 아티스트" },
  calm: { key: "content-music-indie", genre: "인디", name: "인디 음악" },
  bored: { key: "content-music-electronic", genre: "일렉트로닉", name: "일렉트로닉 및 EDM 아티스트" },
  tired: { key: "content-music-ost", genre: "OST", name: "OST" },
  anxious: { key: "content-music-classical", genre: "클래식", name: "클래식 작곡가 및 연주자" },
  sad: { key: "content-music-ballad", genre: "발라드", name: "발라드 및 R&B" },
  angry: { key: "content-music-rock", genre: "록", name: "록 및 얼터너티브 아티스트" },
};

export const MUSIC_KEYS = Object.values(MUSIC).map((m) => m.key);

/** AI들이 많이 꼽은 상위 세 명 중에서 날짜마다 한 명 (같은 날엔 늘 같은 가수) */
export function pickArtist(names: string[], day: string): string | null {
  const top = names.filter(Boolean).slice(0, 3);
  if (!top.length) return null;
  let h = 0;
  for (const c of day) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return top[h % top.length];
}
