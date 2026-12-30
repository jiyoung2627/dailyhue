import { describe, expect, it } from "vitest";
import { ACTIVITIES, ACTIVITY } from "./activities";
import { stepsFor } from "./steps";

describe("지금 해 보기 순서", () => {
  it("모든 처방에 순서가 세 가지씩 있다", () => {
    for (const a of ACTIVITIES) expect(stepsFor(a, null)).toHaveLength(3);
  });
  it("장소 처방은 AI가 가장 많이 꼽은 이름을 첫 단계에 넣는다", () => {
    expect(stepsFor(ACTIVITY.cafe, "카페 가")[0]).toContain("카페 가");
  });
});
