import { ACTIVITY } from "./activities";
import { coverSpec, blend } from "./cover";
import type { Diary } from "./diary";
import { addDays } from "./diary";
import { EMOTION, EMOTIONS, moodScore, type EmotionId } from "./emotions";
import { prescribe } from "./prescribe";

/**
 * 한 달 돌아보기 (순수 함수)
 * - 감정별 날 수, 대표 색
 * - 나에게 효과 있었던 활동: 다음 날 직접 답한 '해 보니 어땠어요?'가 있으면 그걸 먼저 쓰고,
 *   없으면 그 활동을 한 날보다 다음 날 기분 점수가 얼마나 올랐나 (다음 날 기록이 있을 때만)
 * - 다음 달 처방: 효과 있었던 활동 + 가장 많았던 감정에 맞는 활동
 */
export type MonthReview = {
  month: string; // YYYY-MM
  days: { day: string; emotion: EmotionId; color: string; done: number; picks: number }[];
  counts: { emotion: EmotionId; days: number }[];
  topEmotion: EmotionId | null;
  doneTotal: number;
  pickTotal: number;
  helpful: { id: string; lift: number; times: number; liked: number }[];
  often: { id: string; times: number }[];
  plan: string[];
};

export function reviewMonth(diary: Diary, month: string): MonthReview {
  const days = Object.keys(diary)
    .filter((d) => d.startsWith(month))
    .sort()
    .map((day) => {
      const r = diary[day];
      return { day, emotion: r.emotion, color: blend(coverSpec(r.emotion, r.picks, r.done).stops), done: r.done.length, picks: r.picks.length };
    });

  const counts = EMOTIONS.map((e) => ({ emotion: e.id, days: days.filter((d) => d.emotion === e.id).length }))
    .filter((c) => c.days > 0)
    .sort((a, b) => b.days - a.days);

  const lifts = new Map<string, number[]>();
  const times = new Map<string, number>();
  const liked = new Map<string, number>();
  for (const { day } of days) {
    const r = diary[day];
    for (const id of r.done) times.set(id, (times.get(id) ?? 0) + 1);
    let lift: number;
    if (r.felt !== undefined) {
      // 직접 답한 느낌을 먼저 (좋아졌어요 = 기분 점수 2만큼 오른 것과 같게 본다)
      lift = r.felt * 2;
      if (r.felt === 1) for (const id of r.done) liked.set(id, (liked.get(id) ?? 0) + 1);
    } else {
      const next = diary[addDays(day, 1)];
      if (!next) continue;
      lift = moodScore(next.emotion, next.intensity) - moodScore(r.emotion, r.intensity);
    }
    for (const id of r.done) lifts.set(id, [...(lifts.get(id) ?? []), lift]);
  }
  const helpful = [...lifts.entries()]
    .map(([id, l]) => ({ id, lift: l.reduce((a, b) => a + b, 0) / l.length, times: l.length, liked: liked.get(id) ?? 0 }))
    .filter((h) => h.lift > 0 && ACTIVITY[h.id])
    .sort((a, b) => b.lift - a.lift || b.times - a.times)
    .slice(0, 3);
  const often = [...times.entries()]
    .map(([id, t]) => ({ id, times: t }))
    .filter((o) => ACTIVITY[o.id])
    .sort((a, b) => b.times - a.times)
    .slice(0, 3);

  const topEmotion = counts[0]?.emotion ?? null;
  const plan: string[] = helpful.map((h) => h.id);
  if (topEmotion) {
    for (const p of prescribe({ emotion: topEmotion, intensity: 2, recent: often.map((o) => o.id) }, 6)) {
      if (plan.length >= 3) break;
      if (!plan.includes(p.id)) plan.push(p.id);
    }
  }

  return {
    month,
    days,
    counts,
    topEmotion,
    doneTotal: days.reduce((a, d) => a + d.done, 0),
    pickTotal: days.reduce((a, d) => a + d.picks, 0),
    helpful,
    often,
    plan: plan.slice(0, 3),
  };
}

export const nextMonth = (m: string) => {
  const [y, mo] = m.split("-").map(Number);
  return mo === 12 ? `${y + 1}-01` : `${y}-${String(mo + 1).padStart(2, "0")}`;
};
export const prevMonth = (m: string) => {
  const [y, mo] = m.split("-").map(Number);
  return mo === 1 ? `${y - 1}-12` : `${y}-${String(mo - 1).padStart(2, "0")}`;
};

export const emotionLabel = (id: EmotionId) => EMOTION[id].label;
