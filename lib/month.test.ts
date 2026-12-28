import { describe, expect, it } from "vitest";
import { coverSpec, mix, blend } from "./cover";
import { reviewMonth, nextMonth, prevMonth } from "./month";
import type { Diary } from "./diary";
import { addDays, today } from "./diary";

describe("coverSpec", () => {
  it("하나도 안 하면 감정 색 100%, 다 하면 감정 40%", () => {
    const none = coverSpec("tired", ["sleep", "spa", "tea"], []);
    expect(none.stops).toHaveLength(1);
    expect(none.stops[0].share).toBe(1);
    const all = coverSpec("tired", ["sleep", "spa", "tea"], ["sleep", "spa", "tea"]);
    expect(all.stops[0].share).toBeCloseTo(0.4);
    expect(all.stops.slice(1).reduce((a, s) => a + s.share, 0)).toBeCloseTo(0.6);
    expect(all.progress).toBe(1);
  });

  it("무늬와 움직임은 했어요를 누른 활동의 데이터로", () => {
    const c = coverSpec("tired", ["sleep", "spa"], ["sleep"], { patterns: { sleep: [0.6, 0.3, 0] }, agreement: { sleep: 0.25 } });
    expect(c.patterns).toEqual([{ color: expect.any(String), bars: [0.6, 0.3] }]);
    expect(c.wave).toBeCloseTo(0.75);
  });

  it("색 섞기", () => {
    expect(mix("#000000", "#ffffff", 0.5)).toBe("#808080");
    expect(blend([{ color: "#ff0000", share: 1, label: "" }, { color: "#0000ff", share: 1, label: "" }])).toBe("#800080");
  });
});

describe("reviewMonth", () => {
  const rec = (emotion: Diary[string]["emotion"], done: string[], intensity = 2) => ({ emotion, intensity, memo: "", picks: ["sleep", "spa", "tea"], done, at: 0 });
  const diary: Diary = {
    "2026-12-01": rec("tired", ["sleep"]),
    "2026-12-02": rec("calm", ["tea"]),
    "2026-12-03": rec("tired", ["spa"]),
    "2026-12-04": rec("sad", []),
    "2026-11-30": rec("joy", []),
  };

  it("이번 달만 세고, 다음 날 기분이 오른 활동을 찾는다", () => {
    const r = reviewMonth(diary, "2026-12");
    expect(r.days).toHaveLength(4);
    expect(r.topEmotion).toBe("tired");
    expect(r.helpful.map((h) => h.id)).toEqual(["sleep"]);
    expect(r.plan[0]).toBe("sleep");
    expect(r.plan).toHaveLength(3);
    expect(r.doneTotal).toBe(3);
  });

  it("달 넘기기와 날짜", () => {
    expect(nextMonth("2026-12")).toBe("2027-01");
    expect(prevMonth("2027-01")).toBe("2026-12");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(today(new Date("2026-12-27T16:00:00Z"))).toBe("2026-12-28");
  });
});

describe("어제 처방 어땠어요?", () => {
  it("직접 답한 '좋아졌어요'가 잘 맞았던 처방에 먼저 들어간다", () => {
    const base = { intensity: 2, memo: "", at: 0 };
    const d: Diary = {
      "2026-12-01": { ...base, emotion: "tired", picks: ["tea", "sleep"], done: ["tea"], felt: 1 },
      "2026-12-02": { ...base, emotion: "tired", picks: ["sleep"], done: ["sleep"], felt: -1 },
      "2026-12-03": { ...base, emotion: "tired", picks: [], done: [] },
    };
    const r = reviewMonth(d, "2026-12");
    expect(r.helpful.map((h) => h.id)).toEqual(["tea"]);
    expect(r.helpful[0].liked).toBe(1);
  });
});
