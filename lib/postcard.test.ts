import { describe, expect, it } from "vitest";
import { decodePostcard, encodePostcard } from "./postcard";

describe("엽서 링크", () => {
  it("한글 메모와 노래를 담아도 그대로 돌아온다", () => {
    const card = { d: "2026-12-28", e: "sad" as const, a: ["tea", "music"], m: "어제 잠을 못 잤어", t: "이 노래 들어 봐", s: { g: "발라드", ar: "성시경", ti: "내게 오는 길", u: "https://music.apple.com/us/album/x/1?i=2" } };
    expect(decodePostcard(encodePostcard(card))).toEqual({ ...card, s: { ...card.s, u: "https://music.apple.com/us/song/2" } });
  });
  it("링크가 짧다 (메신저 미리 보기용)", () => {
    const card = { d: "2026-12-28", e: "sad" as const, a: ["tea", "music", "journal"], m: "어제 잠을 거의 못 자서 하루 종일 멍했어", t: "오늘 이 노래 듣고 좀 나아졌어. 너도 들어 봐", s: { g: "발라드", ar: "성시경", ti: "내게 오는 길", u: "https://music.apple.com/us/album/x/1680682782?i=1680684061" }, r: { d: "2026-12-27", e: "calm" as const, t: "요즘 너무 지친다" } };
    expect(encodePostcard(card).length).toBeLessThan(360);
    expect(decodePostcard(encodePostcard(card))?.r?.t).toBe("요즘 너무 지친다");
  });
  it("이상한 값은 걸러 낸다", () => {
    expect(decodePostcard("not-a-card")).toBeNull();
    const bad = decodePostcard(encodePostcard({ d: "2026-12-28", e: "sad", a: ["nope", "tea"], s: { g: "x", ar: "y", u: "https://evil.example/" } }));
    expect(bad?.a).toEqual(["tea"]);
    expect(bad?.s?.u).toBeUndefined();
  });
});

describe("메신저를 거친 엽서 링크", () => {
  it("끝에 붙은 글자나 쿼리가 있어도 열린다", () => {
    const code = encodePostcard({ d: "2026-12-28", e: "joy", a: ["tea"], t: "안녕" });
    expect(decodePostcard(code + ")")?.t).toBe("안녕");
    expect(decodePostcard(code + "?fbclid=abc")?.t).toBe("안녕");
    expect(decodePostcard(encodeURIComponent(code) + "%20")?.t).toBe("안녕");
  });
});

describe("특별 우표를 붙인 엽서", () => {
  it("특별 우표가 링크로 함께 가고, 모르는 값은 걸러진다", () => {
    const code = encodePostcard({ d: "2026-12-28", e: "joy", a: ["tea"], b: ["week", "rainbow"] });
    expect(decodePostcard(code)?.b).toEqual(["week", "rainbow"]);
    const bad = Buffer.from(JSON.stringify(["261228", "joy", ["tea"], 0, 0, 0, 0, ["week", "hack"]])).toString("base64url");
    expect(decodePostcard(bad)?.b).toEqual(["week"]);
  });
});
