import "server-only"; // 브라우저 코드에 섞이면 빌드가 실패한다 → API 키 노출 방지

import { GenRankError } from "./errors";
import type { CategoryData, Citations, History, Matrix, QuestionResults, Questions, Rankings } from "./types";
import { sampleCategory } from "./sample";

/**
 * GenRank.com API v2 호출 (서버 전용)
 * - API 키는 환경변수 GENRANK_API_KEY 에서만 읽는다. 코드·저장소·브라우저에는 없다.
 * - 같은 요청은 하루 동안 캐시한다. 처방 카드가 열릴 때 그 업종만 부르므로(업종당 4번) 하루 100번 안쪽으로 쓴다.
 * - 키가 없으면 가짜 샘플 데이터로 동작하고, 화면에 분명히 표시한다.
 * - 받은 데이터를 저장소에 저장하지 않는다 (색인 재배포 금지).
 */

const BASE = "https://www.genrank.com/api/v2";
export const REVALIDATE_SECONDS = 60 * 60 * 24 * 3; // GenRank 순위는 한 주에 한 번 바뀌어서 사흘 동안 같은 응답을 다시 쓴다 (API 한도 아끼기)

// 붙여 넣을 때 섞인 앞뒤 공백·줄바꿈·따옴표를 지운다 (그대로 두면 요청 머리글이 깨져 호출이 실패한다)
const apiKey = () => (process.env.GENRANK_API_KEY ?? "").trim().replace(/^["']|["']$/g, "");
/** 느린 응답 한도: 이보다 늦으면 요청을 끊는다 (서버 쪽). 브라우저 쪽은 useCare.ts 의 SLOW_MS(4초 안내)·15초 끊기 */
export const FETCH_TIMEOUT_MS = 8000;
export const isSampleMode = () => !apiKey();

async function get<T>(path: string, params: Record<string, string | number> = {}): Promise<T> {
  const url = new URL(BASE + path);
  url.searchParams.set("language", "ko");
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
  // 느린 응답: GenRank 서버가 FETCH_TIMEOUT_MS 안에 답하지 않으면 끊고 'TIMEOUT' 오류로 바꾼다 (화면은 "응답이 늦어요" + 다시 시도)
  let res: Response;
  try {
    res = await fetch(url, {
      headers: { Authorization: `Bearer ${apiKey()}` },
      next: { revalidate: REVALIDATE_SECONDS },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
  } catch (e) {
    const name = (e as Error)?.name;
    if (name === "TimeoutError" || name === "AbortError") throw new GenRankError(504, "TIMEOUT", `GenRank 응답이 ${FETCH_TIMEOUT_MS / 1000}초 안에 오지 않았어요`);
    throw e;
  }
  if (!res.ok) {
    let code = "UNKNOWN";
    let msg = res.statusText;
    try {
      const body = (await res.json()) as { error?: string; code?: string };
      code = body.code ?? code;
      msg = body.error ?? msg;
    } catch {}
    throw new GenRankError(res.status, code, msg);
  }
  return (await res.json()) as T;
}

/** 업종 하나: 순위(측정 주·지난주 순위), AI별 추천 횟수, 실제 질문, AI가 참고한 글. 일부가 실패해도 나머지는 쓴다 */
export async function getCategoryData(key: string): Promise<CategoryData> {
  if (isSampleMode()) return sampleCategory(key);
  const k = encodeURIComponent(key);
  const errors: unknown[] = [];
  const soft = <T,>(p: Promise<T>) => p.catch((e) => (errors.push(e), null));
  const [rankings, matrix, questions, citations, history] = await Promise.all([
    soft(get<Rankings>(`/categories/${k}/rankings`, { limit: 10 })),
    soft(get<Matrix>(`/categories/${k}/matrix`, { limit: 10 })),
    soft(get<Questions>(`/categories/${k}/questions`, { limit: 20 })),
    soft(get<Citations>(`/categories/${k}/citations`, { limit: 8, urls: 1 })),
    soft(getHistory(key)),
  ]);
  // 다 실패하면(한도 초과 등) 오류를 그대로 올려 화면에 이유를 보여 준다
  if (errors.length === 5) throw errors[0];
  return { key, rankings, matrix, questions, citations, history, sample: false };
}

/**
 * 첫 화면용 가벼운 조회: 순위와 AI별 추천 횟수만 (처방 카드와 같은 주소·같은 조건이라 캐시를 함께 쓴다)
 */
export async function getCategoryLite(key: string): Promise<CategoryData> {
  if (isSampleMode()) return sampleCategory(key);
  const k = encodeURIComponent(key);
  const [rankings, matrix, history] = await Promise.all([
    get<Rankings>(`/categories/${k}/rankings`, { limit: 10 }),
    get<Matrix>(`/categories/${k}/matrix`, { limit: 10 }),
    getHistory(key).catch(() => null), // 흐름은 없어도 첫 화면은 보여 준다
  ]);
  return { key, rankings, matrix, questions: null, citations: null, history, sample: false };
}

/** 지난 8주 동안 상위 5곳의 주마다 순위 (꾸준히 추천받는 곳 찾기) */
export function getHistory(key: string): Promise<History> {
  return get<History>(`/categories/${encodeURIComponent(key)}/history`, { weeks: 8, top: 5 });
}

/** 질문 하나에 AI마다 실제로 한 답 (질문 페이지에서만, 사흘 캐시) */
export async function getQuestionResults(slug: string): Promise<QuestionResults | null> {
  if (isSampleMode()) return null;
  return get<QuestionResults>(`/questions/${encodeURIComponent(slug)}/results`);
}

/** 키 모양 점검: 글자는 내보내지 않고 길이와 쓸 수 없는 글자 수만 (키가 바르게 들어갔는지 확인용) */
export function keyShape(): string {
  const k = apiKey();
  const bad = [...k].filter((c) => c.charCodeAt(0) < 33 || c.charCodeAt(0) > 126).length;
  return `len${k.length}-bad${bad}${k.includes("=") ? "-eq" : ""}`;
}

/** 원인 파악용 짧은 코드 (키나 주소 같은 민감한 값은 넣지 않는다) */
export function errorCode(e: unknown): string {
  if (e instanceof GenRankError) return `${e.status}:${e.code}`;
  if (e instanceof Error) {
    // 메시지는 그대로 내보내지 않고 종류만 (머리글 오류 메시지에는 키가 섞일 수 있음)
    const m = e.message.toLowerCase();
    const kind = m.includes("header") ? "header" : m.includes("fetch failed") ? "network" : m.includes("abort") || m.includes("timeout") ? "timeout" : m.includes("json") ? "json" : "other";
    const cause = (e as { cause?: { code?: string } }).cause?.code ?? "";
    return [e.name, kind, cause].filter(Boolean).join(":");
  }
  return "unknown";
}

export function friendlyError(e: unknown): string {
  if (e instanceof GenRankError) {
    if (e.code === "RATE_LIMITED") return "요청이 잠시 몰렸어요. 1분 뒤에 다시 시도해 주세요.";
    if (e.code === "QUOTA_EXCEEDED") return "오늘 데이터 요청 한도를 다 썼어요. 내일 다시 찾아와 주세요.";
    if (e.status === 401 || e.status === 403) return "데이터 연결 설정(API 키)을 확인하고 있어요. 잠시 뒤 다시 시도해 주세요.";
    if (e.status === 404) return "이 업종은 아직 AI 추천 데이터가 없어요.";
    if (e.code === "TIMEOUT") return "GenRank 응답이 늦어요. 잠시 뒤 다시 시도해 주세요.";
  }
  return "AI 추천 데이터를 불러오지 못했어요. 잠시 뒤 다시 시도해 주세요.";
}
