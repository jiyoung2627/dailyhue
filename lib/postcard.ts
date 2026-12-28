import { ACTIVITY } from "./activities";
import { EMOTION, type EmotionId } from "./emotions";

/**
 * 엽서: 오늘의 우표를 친구에게 보내는 링크. 내용은 서버에 저장하지 않고 링크 안에만 담는다.
 * d 날짜 · e 감정 · a 한 처방 · m 한 줄 메모(보낼 때 고른 경우만) · t 전하는 말 · s 오늘의 음악
 */
export type Postcard = {
  d: string;
  e: EmotionId;
  a: string[];
  m?: string;
  t?: string;
  s?: { g: string; ar: string; ti?: string; u?: string };
};

export const POSTCARD_MSG_MAX = 60;

function toB64Url(s: string): string {
  const bytes = new TextEncoder().encode(s);
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromB64Url(s: string): string {
  const b = s.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b + "===".slice((b.length + 3) % 4));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

export function encodePostcard(p: Postcard): string {
  return toB64Url(JSON.stringify(p));
}

const cut = (v: unknown, n: number) => (typeof v === "string" ? v.replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n) : undefined);

/** 링크에서 엽서를 읽는다. 모양이 이상하면 null (받은 값은 하나하나 확인한다) */
export function decodePostcard(code: string): Postcard | null {
  try {
    if (code.length > 2000) return null;
    const raw = JSON.parse(fromB64Url(decodeURIComponent(code))) as Record<string, unknown>;
    const d = cut(raw.d, 10);
    const e = raw.e as EmotionId;
    if (!d || !/^\d{4}-\d{2}-\d{2}$/.test(d) || !EMOTION[e]) return null;
    const a = Array.isArray(raw.a) ? raw.a.filter((x): x is string => typeof x === "string" && !!ACTIVITY[x]).slice(0, 3) : [];
    const s0 = raw.s as Record<string, unknown> | undefined;
    const u = cut(s0?.u, 300);
    const s =
      s0 && cut(s0.ar, 60)
        ? { g: cut(s0.g, 20) ?? "", ar: cut(s0.ar, 60)!, ti: cut(s0.ti, 120), u: u && /^https:\/\/music\.apple\.com\//.test(u) ? u : undefined }
        : undefined;
    return { d, e, a, m: cut(raw.m, 120) || undefined, t: cut(raw.t, POSTCARD_MSG_MAX) || undefined, s };
  } catch {
    return null;
  }
}
