import { describe, expect, it } from "vitest";
import { decodePostcard, encodePostcard } from "./postcard";

describe("엽서 링크", () => {
  it("한글 메모와 노래를 담아도 그대로 돌아온다", () => {
    const card = { d: "2026-12-28", e: "sad" as const, a: ["tea", "music"], m: "어제 잠을 못 잤어", t: "이 노래 들어 봐", s: { g: "발라드", ar: "성시경", ti: "내게 오는 길", u: "https://music.apple.com/us/album/x/1?i=2" } };
    expect(decodePostcard(encodePostcard(card))).toEqual(card);
  });
  it("이상한 값은 걸러 낸다", () => {
    expect(decodePostcard("not-a-card")).toBeNull();
    const bad = decodePostcard(encodePostcard({ d: "2026-12-28", e: "sad", a: ["nope", "tea"], s: { g: "x", ar: "y", u: "https://evil.example/" } }));
    expect(bad?.a).toEqual(["tea"]);
    expect(bad?.s?.u).toBeUndefined();
  });
});
