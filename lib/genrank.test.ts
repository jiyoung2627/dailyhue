import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { friendlyError, getCategoryLite } from "./genrank";

describe("느린 응답", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("GenRank가 제때 답하지 않으면 '응답이 늦어요' 오류로 바꾼다", async () => {
    vi.stubEnv("GENRANK_API_KEY", "test");
    vi.stubGlobal("fetch", vi.fn(async () => {
      throw Object.assign(new Error("timeout"), { name: "TimeoutError" });
    }));
    const err = await getCategoryLite("places-cafes").then(() => null, (e) => e);
    expect(err).not.toBeNull();
    expect(friendlyError(err)).toContain("응답이 늦어요");
  });
});
