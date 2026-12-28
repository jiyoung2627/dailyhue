"use client";

import { useCallback, useEffect, useState } from "react";
import type { Care } from "@/lib/types";

/** 처방 카드의 AI 추천 데이터: 같은 업종은 한 번만 부른다 (이 방문 동안 기억) */
const memo = new Map<string, Promise<Care>>();

function load(key: string): Promise<Care> {
  let p = memo.get(key);
  if (!p) {
    p = fetch(`/api/care/${encodeURIComponent(key)}`, { signal: AbortSignal.timeout(15000) }).then(async (r) => {
      const body = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(body?.error || "AI 추천 데이터를 불러오지 못했어요.");
      return body as Care;
    });
    p.catch(() => memo.delete(key)); // 실패한 건 다시 시도할 수 있게
    memo.set(key, p);
  }
  return p;
}

export type CareState = { status: "loading" } | { status: "ok"; care: Care } | { status: "error"; error: string };

/** 느린 응답: 4초가 지나도 데이터가 없으면 카드에 '조금 오래 걸리고 있어요'를 보여 준다 (빈·오류 상태는 CareCard에서) */
export const SLOW_MS = 4000;

export function useCare(key: string): CareState & { retry: () => void; slow: boolean } {
  const [state, setState] = useState<CareState>({ status: "loading" });
  const [slow, setSlow] = useState(false);
  const [n, setN] = useState(0);
  useEffect(() => {
    let live = true;
    setState({ status: "loading" });
    setSlow(false);
    const t = setTimeout(() => live && setSlow(true), SLOW_MS);
    load(key)
      .then((care) => live && setState({ status: "ok", care }))
      .catch((e: Error) =>
        live && setState({ status: "error", error: e.name === "TimeoutError" ? "응답이 너무 늦어요. 잠시 뒤 다시 시도해 주세요." : e.message }),
      )
      .finally(() => clearTimeout(t));
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [key, n]);
  const retry = useCallback(() => setN((x) => x + 1), []);
  return { ...state, retry, slow };
}

export const loadCare = load;
