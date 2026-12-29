import { ACTIVITIES, ACTIVITY } from "./activities";
import { EMOTION, type EmotionId } from "./emotions";

/**
 * 오늘의 처방: 감정·강도·메모·최근 기록·다음 달 계획으로 활동 3개를 고른다 (순수 함수).
 * - 감정마다 정해 둔 후보에 점수를 주고, 메모에 나온 낱말과 맞는 활동에 점수를 더한다.
 * - 최근 사흘 동안 이미 한 활동은 조금 덜 고르고, 다음 달 계획에 든 활동은 조금 더 고른다.
 * - 마음 상담은 힘든 감정이 아주 강하거나 메모에 그런 말이 있을 때만 넣는다.
 */
export type PrescribeInput = {
  emotion: EmotionId;
  intensity: number; // 1~3
  memo?: string;
  recent?: string[]; // 최근에 한 활동 id
  boost?: string[]; // 다음 달 계획에 든 활동 id
  want?: string[]; // '지금 필요한 것'으로 고른 쪽의 활동 id
  together?: boolean; // 누군가와 함께하고 싶다고 골랐는지
};

export type Prescription = { id: string; score: number; reason: "emotion" | "memo" | "plan" | "want" };

export function prescribe({ emotion, intensity, memo = "", recent = [], boost = [], want = [], together = false }: PrescribeInput, count = 3): Prescription[] {
  const e = EMOTION[emotion];
  const text = memo.replace(/\s+/g, "");
  const scores = new Map<string, Prescription>();

  // 감정 후보는 앞에 둔 것일수록 높게 (후보 수와 관계없이 6점에서 시작)
  e.activities.forEach((id, i) => scores.set(id, { id, score: (6 * (e.activities.length - i)) / e.activities.length, reason: "emotion" }));

  if (text) {
    for (const a of ACTIVITIES) {
      const hits = a.words.filter((w) => text.includes(w)).length;
      if (!hits) continue;
      const cur = scores.get(a.id);
      const add = hits * 3;
      scores.set(a.id, { id: a.id, score: (cur?.score ?? 0) + add, reason: add >= (cur?.score ?? 0) ? "memo" : (cur?.reason ?? "memo") });
    }
  }
  for (const id of boost) {
    const cur = scores.get(id);
    if (cur) scores.set(id, { ...cur, score: cur.score + 2, reason: cur.reason === "emotion" ? "plan" : cur.reason });
  }
  for (const id of want) {
    const cur = scores.get(id);
    scores.set(id, cur ? { ...cur, score: cur.score + 2.5, reason: cur.reason === "memo" ? "memo" : "want" } : { id, score: 3, reason: "want" });
  }
  for (const id of recent) {
    const cur = scores.get(id);
    if (cur) scores.set(id, { ...cur, score: cur.score - 1.5 });
  }

  const heavy = (emotion === "sad" || emotion === "anxious") && (intensity >= 3 || together);
  const memoCare = ACTIVITY.counseling.words.some((w) => text.includes(w));
  if (!heavy && !memoCare) scores.delete("counseling");
  else if (scores.has("counseling")) scores.set("counseling", { ...scores.get("counseling")!, score: Math.max(scores.get("counseling")!.score, 5) });

  const sorted = [...scores.values()].filter((p) => ACTIVITY[p.id]).sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
  if (!want.length) return sorted.slice(0, count);

  // '지금 필요한 것'을 골랐으면 처방 3개 중 2개는 그쪽에서 (감정에 잘 맞는 순으로), 나머지 하나는 감정·메모에서 가장 잘 맞는 것
  const wanted = new Set(want);
  const fromWant = sorted.filter((p) => wanted.has(p.id)).slice(0, Math.max(1, count - 1));
  const rest = sorted.filter((p) => !fromWant.includes(p));
  return [...fromWant, ...rest.slice(0, count - fromWant.length)].sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
}

/** 두 문장이 얼마나 비슷한지: 글자 두 개씩 묶음이 얼마나 겹치나 (0~1) */
export function similarity(a: string, b: string): number {
  const grams = (s: string) => {
    const t = s.replace(/[^\p{L}\p{N}]/gu, "");
    const g = new Set<string>();
    for (let i = 0; i < t.length - 1; i++) g.add(t.slice(i, i + 2));
    return g;
  };
  const A = grams(a);
  const B = grams(b);
  if (!A.size || !B.size) return 0;
  let n = 0;
  for (const x of A) if (B.has(x)) n++;
  return n / Math.min(A.size, B.size);
}

/** 메모와 가장 닮은 실제 질문 (닮은 정도가 너무 낮으면 첫 질문) */
export function closestQuestion<T extends { text: string }>(memo: string, questions: T[]): { q: T; score: number } | null {
  if (!questions.length) return null;
  if (!memo.trim()) return { q: questions[0], score: 0 };
  let best = { q: questions[0], score: -1 };
  for (const q of questions) {
    const s = similarity(memo, q.text);
    if (s > best.score) best = { q, score: s };
  }
  return best;
}
