import { ACTIVITY } from "./activities";
import { EMOTION, type EmotionId } from "./emotions";

/**
 * 오늘의 표지: 감정 색이 바탕이고, '했어요'를 누른 활동의 색이 한 만큼 섞인다 (순수 함수).
 * - 처방 3개 중 하나도 안 했으면 감정 색 100%
 * - 하나 할 때마다 활동 색이 차지하는 몫이 늘어난다 (3개 다 하면 감정 40% · 활동 60%)
 * - 활동마다 AI 추천 비율을 무늬(줄 굵기)로 남긴다
 */
export type CoverStop = { color: string; share: number; label: string };
export type CoverSpec = {
  emotion: EmotionId;
  stops: CoverStop[];
  /** 활동 비율 (0~1): 한 만큼 */
  progress: number;
  /** 무늬: 활동마다 AI 추천 비율 묶음 */
  patterns: { color: string; bars: number[] }[];
  /** 움직임 세기 (0~1): AI 의견이 엇갈릴수록 크다 */
  wave: number;
};

export function coverSpec(
  emotion: EmotionId,
  picks: string[],
  done: string[],
  data: { patterns?: Record<string, number[]>; agreement?: Record<string, number> } = {},
): CoverSpec {
  const doneIn = picks.filter((id) => done.includes(id) && ACTIVITY[id]);
  const total = Math.max(1, picks.length);
  const progress = doneIn.length / total;
  const activityShare = 0.6 * progress;
  const e = EMOTION[emotion];
  const stops: CoverStop[] = [{ color: e.color, share: 1 - activityShare, label: e.label }];
  for (const id of doneIn) stops.push({ color: ACTIVITY[id].color, share: activityShare / doneIn.length, label: ACTIVITY[id].title });

  const patterns = doneIn
    .map((id) => ({ color: ACTIVITY[id].color, bars: (data.patterns?.[id] ?? []).filter((x) => x > 0).slice(0, 6) }))
    .filter((p) => p.bars.length > 0);

  const agrees = doneIn.map((id) => data.agreement?.[id]).filter((x): x is number => typeof x === "number");
  const wave = agrees.length ? 1 - agrees.reduce((a, b) => a + b, 0) / agrees.length : 0.3;

  return { emotion, stops, progress, patterns, wave: Math.max(0, Math.min(1, wave)) };
}

/** 두 색을 t 만큼 섞기 (#rrggbb) */
export function mix(a: string, b: string, t: number): string {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join("");
}

/** 표지들의 대표 색 (한 달 표지용): 몫만큼 섞은 평균 */
export function blend(stops: CoverStop[]): string {
  let r = 0, g = 0, b = 0, s = 0;
  for (const st of stops) {
    const v = [1, 3, 5].map((i) => parseInt(st.color.slice(i, i + 2), 16));
    r += v[0] * st.share; g += v[1] * st.share; b += v[2] * st.share; s += st.share;
  }
  if (!s) return "#cccccc";
  return "#" + [r, g, b].map((v) => Math.round(v / s).toString(16).padStart(2, "0")).join("");
}
