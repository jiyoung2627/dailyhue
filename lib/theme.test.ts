import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { ACTIVITY } from "./activities";
import { pickTheme } from "./insights";
import type { CategoryData } from "./types";

const hist = (moves: boolean): CategoryData => {
  const weeks = ["2026-11-29", "2026-12-06", "2026-12-13", "2026-12-20"];
  return {
    key: "k",
    rankings: null,
    matrix: null,
    questions: null,
    citations: null,
    sample: false,
    history: {
      weeks: weeks.map((w) => ({ week_start: w })),
      entities: ["a", "b", "c"].map((id) => ({ id, slug: id, name: id.toUpperCase(), current_rank: 1 })),
      points: weeks.flatMap((w, i) => ["a", "b", "c"].map((id, j) => ({ week_start: w, entity_id: id, rank: moves ? ((j + i) % 3) + 1 : j + 1 }))),
    },
  };
};

describe("이번 달 우표 주제", () => {
  it("AI 추천 순위가 가장 많이 바뀐 업종을 고른다", () => {
    const t = pickTheme([{ activity: ACTIVITY.tea, d: hist(false) }, { activity: ACTIVITY.flower, d: hist(true) }], "2026-12-20");
    expect(t?.activityId).toBe("flower");
    expect(t?.moves).toBeGreaterThan(0);
  });
  it("아무것도 안 바뀌었으면 주제를 고르지 않는다", () => {
    expect(pickTheme([{ activity: ACTIVITY.tea, d: hist(false) }], "2026-12-20")).toBeNull();
  });
});
