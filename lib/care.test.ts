import { describe, expect, it } from "vitest";
import { toCare } from "./care";
import type { CategoryData } from "./types";

const surfaces = ["a", "b", "c", "d"].map((id) => ({ model_id: id, name: id.toUpperCase(), role: "scored" as const, weight: 1 }));
const row = (name: string, rank: number, m: number[]) => ({ id: name, name, rank, cells: m.map((mentions, i) => ({ model_id: surfaces[i].model_id, trials: 10, mentions })) });

const data = (rows: ReturnType<typeof row>[], extra: Partial<CategoryData> = {}): CategoryData => ({
  key: "k",
  sample: false,
  matrix: { surfaces, rows },
  rankings: {
    week_start: "2026-12-20",
    rankings: [
      { id: "1", slug: "x", name: "X", rank: 1, previous_rank: 1 },
      { id: "2", slug: "y", name: "Y", rank: 2, previous_rank: 5 },
      { id: "3", slug: "z", name: "Z", rank: 3, previous_rank: null },
    ],
  },
  questions: { questions: [{ id: "q", slug: "q", text: "질문" }] },
  citations: {
    domains: [
      { domain: "a.com", responses: 3, urls: [{ url: "https://product.shopping.naver.com/x", title: "상품" }, { url: "https://a.com/1", title: "글" }] },
      { domain: "b.com", responses: 1 },
      { domain: "genrank.com", responses: 1 },
    ],
  },
  ...extra,
});

describe("toCare", () => {
  it("AI 4곳 모두 X를 1등으로 꼽으면 한목소리(1)이고 X가 안심 처방", () => {
    const c = toCare(data([row("X", 1, [8, 9, 7, 8]), row("Y", 2, [3, 2, 4, 1]), row("Z", 3, [1, 0, 0, 2])]));
    expect(c.aiCount).toBe(4);
    expect(c.agreement).toBe(1);
    expect(c.consensus.map((b) => b.name)).toEqual(["X"]);
    expect(c.friends.map((f) => f.pick)).toEqual(["X", "X", "X", "X"]);
    expect(c.brands[0].slug).toBe("x");
  });

  it("AI마다 1등이 다르면 일치도가 낮고, 한 곳만 꼽은 곳이 새로운 처방", () => {
    const c = toCare(data([row("X", 1, [8, 1, 1, 2]), row("Y", 2, [1, 8, 2, 1]), row("Z", 3, [1, 2, 8, 1]), row("W", 4, [0, 1, 1, 7])]));
    expect(c.agreement).toBe(0.25);
    expect(c.variety.length).toBeGreaterThan(0);
    expect(c.variety.every((b) => b.topOf <= 1)).toBe(true);
  });

  it("지난주보다 오른 곳과 새로 들어온 곳을 떠오른 이름으로", () => {
    const c = toCare(data([row("X", 1, [5, 5, 5, 5])]));
    expect(c.rising.map((r) => r.name)).toEqual(["Z", "Y"]);
  });

  it("참고 글은 쇼핑·상품·GenRank 페이지를 빼고, 측정 주와 질문을 넘긴다", () => {
    const c = toCare(data([row("X", 1, [5, 5, 5, 5])]));
    expect(c.reads).toEqual([{ url: "https://a.com/1", title: "글", domain: "a.com" }]);
    expect(c.readDomains).toEqual(["a.com", "b.com"]);
    expect(c.week).toBe("2026-12-20");
    expect(c.questions).toHaveLength(1);
  });

  it("데이터가 비어도 깨지지 않는다", () => {
    const c = toCare({ key: "k", sample: false, matrix: null, rankings: null, questions: null, citations: null });
    expect(c.brands).toEqual([]);
    expect(c.agreement).toBe(0);
  });
});

import { josa } from "./format";
describe("조사", () => {
  it("숫자로 끝나는 이름은 읽는 소리대로 조사를 붙인다", () => {
    expect(josa("Claude Haiku 5.5", "은/는")).toBe("Claude Haiku 5.5는");
    expect(josa("GPT-6", "은/는")).toBe("GPT-6은");
  });
});
