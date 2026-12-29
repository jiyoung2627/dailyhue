import { describe, expect, it } from "vitest";
import { computeBadges } from "./badges";
import type { Diary } from "./diary";

const rec = (emotion: string) => ({ emotion, intensity: 2, memo: "", picks: [], done: [], at: 0 }) as Diary[string];

describe("특별 우표", () => {
  it("7일 연속이면 일주일 기념 우표, 하루라도 빠지면 아직", () => {
    const d: Diary = {};
    for (let i = 1; i <= 7; i++) d[`2026-12-0${i}`] = rec("calm");
    expect(computeBadges(d, "2026-12").find((b) => b.id === "week")?.earned).toBe(true);
    delete d["2026-12-04"];
    const w = computeBadges(d, "2026-12").find((b) => b.id === "week")!;
    expect(w.earned).toBe(false);
    expect(w.have).toBe(3);
  });
  it("한 달에 감정 6가지면 무지개, 20일이면 월간 기념", () => {
    const emos = ["joy", "flutter", "calm", "bored", "tired", "anxious"];
    const d: Diary = {};
    for (let i = 1; i <= 20; i++) d[`2026-12-${String(i).padStart(2, "0")}`] = rec(emos[i % 6]);
    const b = computeBadges(d, "2026-12");
    expect(b.find((x) => x.id === "rainbow")?.earned).toBe(true);
    expect(b.find((x) => x.id === "month")?.earned).toBe(true);
    expect(computeBadges(d, "2027-01").find((x) => x.id === "month")?.earned).toBe(false);
  });
});
