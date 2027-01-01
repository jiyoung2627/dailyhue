/** "2026-12-20" → "12월 20일 주" */
export function weekLabel(week: string | null | undefined): string {
  if (!week) return "";
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(week);
  return m ? `${Number(m[2])}월 ${Number(m[3])}일 주` : "";
}

const DAYS = ["일요일", "월요일", "화요일", "수요일", "목요일", "금요일", "토요일"];

/** "2026-12-27" → { date: "12.27", weekday: "토요일", long: "12월 27일 토요일" } */
export function dayLabel(day: string) {
  const d = new Date(day + "T00:00:00Z");
  const mo = d.getUTCMonth() + 1;
  const da = d.getUTCDate();
  const wd = DAYS[d.getUTCDay()];
  return { date: `${mo}.${String(da).padStart(2, "0")}`, weekday: wd, long: `${mo}월 ${da}일 ${wd}` };
}

/** 받침에 맞는 조사: josa("차", "은/는") → "차는" */
export function josa(word: string, pair: "은/는" | "이/가" | "을/를" | "와/과" | "으로/로"): string {
  const ch = word.trim().slice(-1);
  const code = ch.charCodeAt(0) - 0xac00;
  const has = code >= 0 && code <= 11171 ? code % 28 !== 0 : /[013678lmnLMN]$/.test(ch); // 숫자는 읽는 소리로: 일·삼·육·칠·팔·영은 받침, 이·사·오·구는 없음
  const [a, b] = pair.split("/");
  if (pair === "으로/로") return word + (has && code % 28 !== 8 ? a : b);
  return word + (has ? a : b);
}

export const gr = {
  category: (key: string) => `https://www.genrank.com/ko-kr/c/${encodeURIComponent(key)}`,
  brand: (slug: string) => `https://www.genrank.com/ko-kr/e/${encodeURIComponent(slug)}`,
  question: (slug: string) => `https://www.genrank.com/ko-kr/q/${encodeURIComponent(slug)}`,
};
