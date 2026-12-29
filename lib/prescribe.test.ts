import { describe, expect, it } from "vitest";
import { closestQuestion, prescribe, similarity } from "./prescribe";
import { isCrisis } from "./safety";
import { NEEDS, wayFor } from "./activities";

describe("prescribe", () => {
  it("감정마다 정해 둔 후보에서 3개", () => {
    expect(prescribe({ emotion: "tired", intensity: 2 }).map((p) => p.id)).toEqual(["sleep", "spa", "tea"]);
  });

  it("메모에 나온 낱말과 맞는 활동이 앞으로 온다", () => {
    const out = prescribe({ emotion: "tired", intensity: 2, memo: "어깨가 너무 뭉쳤어" });
    expect(out[0].id).toBe("spa");
    expect(out[0].reason).toBe("memo");
  });

  it("최근에 한 활동은 덜, 다음 달 계획에 든 활동은 더 고른다", () => {
    const out = prescribe({ emotion: "tired", intensity: 2, recent: ["sleep"], boost: ["music"] }).map((p) => p.id);
    expect(out).toContain("music");
    expect(out[0]).not.toBe("sleep");
  });

  it("마음 상담은 힘든 감정이 아주 강할 때만", () => {
    expect(prescribe({ emotion: "sad", intensity: 1 }, 6).some((p) => p.id === "counseling")).toBe(false);
    expect(prescribe({ emotion: "sad", intensity: 3 }).some((p) => p.id === "counseling")).toBe(true);
  });
});

describe("similarity / closestQuestion", () => {
  it("닮은 질문을 고른다", () => {
    const qs = [{ text: "카페 추천해 줘" }, { text: "잠이 안 올 때 도움 되는 수면 용품" }];
    expect(closestQuestion("어제 잠이 안 와서 힘들었어", qs)?.q).toBe(qs[1]);
    expect(similarity("", "abc")).toBe(0);
  });
});

describe("isCrisis", () => {
  it("위험한 말을 알아챈다", () => {
    expect(isCrisis("그냥 죽고 싶다")).toBe(true);
    expect(isCrisis("사라지고싶어")).toBe(true);
    expect(isCrisis("오늘 너무 피곤해")).toBe(false);
  });
});

describe("감정 말고 다른 입력도 결과를 바꾼다", () => {
  it("같은 감정이라도 '지금 필요한 것'에 따라 처방이 달라진다", () => {
    const want = (id: string) => [...(NEEDS.find((n) => n.id === id)?.acts ?? [])];
    const rest = prescribe({ emotion: "tired", intensity: 2, want: want("rest") }).map((p) => p.id);
    const move = prescribe({ emotion: "tired", intensity: 2, want: want("move") }).map((p) => p.id);
    expect(move).not.toEqual(rest);
    expect(move.some((id) => (want("move") as string[]).includes(id))).toBe(true);
  });
  it("같은 처방이라도 날짜마다 '해 볼 방법'이 바뀐다", () => {
    const days = ["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05"].map((d) => wayFor("tea", d).title);
    expect(new Set(days).size).toBeGreaterThan(1);
  });
});
