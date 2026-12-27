import { prescribe } from "./prescribe";
import { EMOTIONS, type EmotionId } from "./emotions";
import type { Diary } from "./diary";

/**
 * 예시 한 달: 처음 온 사람이 '한 달 돌아보기'를 바로 볼 수 있게 이번 달 지난 날들을 지어낸 기록으로 채운다.
 * demo: true 로 표시해서 한 번에 지울 수 있다. AI 추천 무늬는 넣지 않는다 (지어낸 데이터를 GenRank.com 데이터처럼 보이지 않게).
 */
export function demoMonth(month: string, todayDay: string): Diary {
  const out: Diary = {};
  const [y, m] = month.split("-").map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const pattern: EmotionId[] = ["tired", "tired", "calm", "anxious", "joy", "bored", "tired", "sad", "calm", "flutter", "angry", "calm", "tired", "joy"];
  let seed = y * 31 + m;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  for (let d = 1; d <= last; d++) {
    const day = `${month}-${String(d).padStart(2, "0")}`;
    if (day >= todayDay) break;
    if (rnd() < 0.2) continue; // 기록 안 한 날도 있다
    const emotion = pattern[(d - 1) % pattern.length] ?? EMOTIONS[0].id;
    const intensity = 1 + Math.floor(rnd() * 3);
    const picks = prescribe({ emotion, intensity: Math.min(intensity, 2) }).map((p) => p.id);
    const done = picks.filter(() => rnd() < 0.55);
    out[day] = { emotion, intensity, memo: "", picks, done, demo: true, at: 0 };
  }
  return out;
}
