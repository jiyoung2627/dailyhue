import type { EmotionId } from "./emotions";

/**
 * 하루 기록: 이 브라우저(localStorage)에만 저장한다. 로그인·서버 저장 없음.
 */
export type DayRecord = {
  emotion: EmotionId;
  intensity: number;
  /** 지금 필요한 것 (고르지 않았으면 없음) */
  need?: string;
  memo: string;
  picks: string[];
  done: string[];
  /** 처방마다 고른 이유: emotion(감정) / memo(메모) / plan(이번 달 계획) */
  reasons?: Record<string, string>;
  /** 했어요를 누를 때 남겨 두는 AI 추천 비율 (이달의 기록용) */
  patterns?: Record<string, number[]>;
  /** 활동별 AI 의견 일치도 (표지 움직임용) */
  agreement?: Record<string, number>;
  /** 했어요를 누른 활동에서 AI가 많이 꼽은 이름 (한 달 돌아보기용) */
  names?: Record<string, string[]>;
  week?: string | null;
  /** 오늘의 음악: 감정에 어울리는 장르에서 AI들이 많이 꼽은 가수 (GenRank.com) */
  music?: { genre: string; artist: string; slug?: string | null; week?: string | null; song?: { title: string; url: string } | null };
  /** 다음 날 물어본 "어제 처방, 해 보니 어땠어요?": 1 좋아졌어요 · 0 그저 그랬어요 · -1 별로였어요 */
  felt?: 1 | 0 | -1;
  /** 그달의 처방 주제 (GenRank 데이터로 고른 주제). 주제 우표를 셀 때 쓴다 */
  theme?: { label: string; color: string; activityId: string } | null;
  /** 예시로 채운 기록 (지울 수 있게 표시) */
  demo?: boolean;
  at: number;
};
export type Diary = Record<string, DayRecord>; // 키: YYYY-MM-DD (한국 시간)

const KEY = "dailyhue:diary:v1";
export const DIARY_EVENT = "dailyhue:diary";

/** 한국 시간 기준 날짜 */
export function today(d = new Date()): string {
  return new Date(d.getTime() + 9 * 3600_000).toISOString().slice(0, 10);
}

export function addDays(day: string, n: number): string {
  const d = new Date(day + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function readDiary(): Diary {
  try {
    const v = JSON.parse(window.localStorage.getItem(KEY) ?? "{}");
    return v && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
}

export function writeDay(day: string, rec: DayRecord) {
  const d = readDiary();
  d[day] = rec;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(d));
  } catch {
    /* 저장이 막힌 브라우저에서는 이번 방문 동안만 */
  }
  window.dispatchEvent(new CustomEvent(DIARY_EVENT));
}

/** 여러 날을 한 번에 쓰거나 지우기 (예시 기록용) */
export function writeMany(update: (d: Diary) => Diary) {
  const d = update(readDiary());
  try {
    window.localStorage.setItem(KEY, JSON.stringify(d));
  } catch {}
  window.dispatchEvent(new CustomEvent(DIARY_EVENT));
}

export function clearDiary() {
  try {
    window.localStorage.removeItem(KEY);
  } catch {}
  window.dispatchEvent(new CustomEvent(DIARY_EVENT));
}
