import { ACTIVITY } from "./activities";
import { addDays, type Diary } from "./diary";

/**
 * 특별 우표: 날마다 받는 일반 우표와 달리, 조건을 채우면 한 번 받는 우표.
 * - 일주일 기념 우표: 7일 연속 기록
 * - 무지개 우표: 한 달 안에 감정 6가지 이상 기록 (감정은 모두 8가지)
 * - 월간 기념 우표: 한 달에 20일 이상 기록
 * - 이달의 주제 우표: 그달 처방 주제(GenRank 4주 흐름으로 고른 업종)의 처방을 한 번 해 보기
 * 기록은 이 기기에만 있으니 특별 우표도 이 기기에서 계산한다.
 */
export type BadgeId = "week" | "rainbow" | "month" | "theme";
export type Badge = {
  id: BadgeId;
  title: string;
  rule: string;
  earned: boolean;
  at: string | null; // 받은 날
  have: number;
  goal: number;
  demo: boolean; // 예시 기록으로 채운 경우
  color?: string; // 주제 우표의 색 (주제 처방의 색)
};

export const BADGE_GOALS = { week: 7, rainbow: 6, month: 20 } as const;

export function computeBadges(diary: Diary, month: string, themeNow?: { activityId: string; month: string } | null): Badge[] {
  const days = Object.keys(diary).sort();
  const isDemo = (d: string) => !!diary[d]?.demo;

  // 일주일: 가장 먼저 7일 연속을 채운 날, 지금 이어지는 연속 기록
  let run = 0;
  let prev: string | null = null;
  let weekAt: string | null = null;
  let weekDemo = false;
  let best = 0;
  let runDemo = false;
  for (const d of days) {
    run = prev && addDays(prev, 1) === d ? run + 1 : 1;
    runDemo = run === 1 ? isDemo(d) : runDemo || isDemo(d);
    best = Math.max(best, run);
    if (run === BADGE_GOALS.week && !weekAt) {
      weekAt = d;
      weekDemo = runDemo;
    }
    prev = d;
  }

  // 이번 달: 감정 가짓수, 기록한 날 수 (해당 달의 기록만)
  const inMonth = days.filter((d) => d.startsWith(month));
  const emos: string[] = [];
  let rainbowAt: string | null = null;
  let monthAt: string | null = null;
  inMonth.forEach((d, i) => {
    if (!emos.includes(diary[d].emotion)) emos.push(diary[d].emotion);
    if (!rainbowAt && emos.length >= BADGE_GOALS.rainbow) rainbowAt = d;
    if (!monthAt && i + 1 >= BADGE_GOALS.month) monthAt = d;
  });
  const monthDemo = inMonth.some(isDemo);

  // 이달의 주제 우표: 그달 기록에 남은 주제(없으면 지금 받은 주제)의 처방을 '했어요' 한 날
  const themeId = inMonth.map((d) => diary[d].theme?.activityId).find(Boolean) ?? (themeNow && themeNow.month === month ? themeNow.activityId : null);
  const themeAct = themeId ? ACTIVITY[themeId] : null;
  const themeAt = themeAct ? (inMonth.find((d) => diary[d].done.includes(themeAct.id) && !isDemo(d)) ?? null) : null;
  const themeBadge: Badge[] = themeAct
    ? [
        {
          id: "theme",
          title: `${Number(month.slice(5))}월 주제 우표`,
          rule: `이달의 처방 주제 '${themeAct.title}'${eulreul(themeAct.title)} 한 번 해 보면 받아요`,
          earned: !!themeAt,
          at: themeAt,
          have: themeAt ? 1 : 0,
          goal: 1,
          demo: false,
          color: themeAct.color,
        },
      ]
    : [];

  return [
    ...themeBadge,
    { id: "week", title: "일주일 기념 우표", rule: "7일 연속 기록하면 받아요", earned: !!weekAt, at: weekAt, have: Math.min(best, BADGE_GOALS.week), goal: BADGE_GOALS.week, demo: weekDemo },
    { id: "rainbow", title: "무지개 우표", rule: "한 달 안에 감정 6가지 이상을 기록하면 받아요", earned: !!rainbowAt, at: rainbowAt, have: Math.min(emos.length, BADGE_GOALS.rainbow), goal: BADGE_GOALS.rainbow, demo: monthDemo },
    { id: "month", title: "월간 기념 우표", rule: "한 달에 20일 이상 기록하면 받아요", earned: !!monthAt, at: monthAt, have: Math.min(inMonth.length, BADGE_GOALS.month), goal: BADGE_GOALS.month, demo: monthDemo },
  ];
}

/** 이미 알려 준 특별 우표 (새로 받은 것만 토스트로 알린다) */
const SEEN = "dailyhue:badges:seen";
export function unseenBadges(badges: Badge[]): Badge[] {
  try {
    const seen: string[] = JSON.parse(window.localStorage.getItem(SEEN) ?? "[]");
    return badges.filter((b) => b.earned && !b.demo && !seen.includes(`${b.id}:${b.at}`));
  } catch {
    return [];
  }
}
export function markSeen(badges: Badge[]) {
  try {
    const seen: string[] = JSON.parse(window.localStorage.getItem(SEEN) ?? "[]");
    window.localStorage.setItem(SEEN, JSON.stringify([...new Set([...seen, ...badges.map((b) => `${b.id}:${b.at}`)])]));
  } catch {}
}

/** 받침이 있으면 '을', 없으면 '를' */
function eulreul(w: string): string {
  const c = w.charCodeAt(w.length - 1);
  return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 !== 0 ? "을" : "를";
}
