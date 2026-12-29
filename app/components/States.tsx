import type { ReactNode } from "react";

/**
 * 화면 상태 모음 (GenRank.com 데이터를 기다리거나 못 받았을 때). 처방 카드(CareCard)와 첫 화면(WeeklyData)이 함께 쓴다.
 * - LoadingState: 불러오는 중 (뼈대 화면)
 * - SlowState: 느린 응답 (4초·8초가 지나도 응답이 없을 때)
 * - EmptyState: 데이터가 비었을 때
 * - ErrorState: 오류·한도 초과일 때 이유와 다시 시도
 */
export function LoadingState({ label = "AI 추천을 불러오는 중…" }: { label?: string }) {
  return (
    <div className="state state-loading care-loading" role="status" aria-busy="true">
      <span className="skel" />
      <span className="skel short" />
      <small>{label}</small>
    </div>
  );
}

export function SlowState({ label = "조금 오래 걸리고 있어요. GenRank.com에서 AI 추천을 받아 오는 중이에요…" }: { label?: string }) {
  return (
    <div className="state state-slow care-loading" role="status" aria-busy="true">
      <span className="skel" />
      <span className="skel short" />
      <small>{label}</small>
    </div>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <p className="state state-empty weekly-empty" role="status">
      {children}
    </p>
  );
}

export function ErrorState({ message, action }: { message: string; action?: ReactNode }) {
  return (
    <p className="state state-error care-error" role="alert">
      {message} {action}
    </p>
  );
}
