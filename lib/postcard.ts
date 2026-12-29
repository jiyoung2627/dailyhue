import { ACTIVITY } from "./activities";
import { EMOTION, type EmotionId } from "./emotions";
import { MUSIC } from "./music";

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
  /** 답장이면: 받았던 엽서의 날짜·감정·말 */
  r?: { d: string; e: EmotionId; t?: string };
  /** 함께 붙인 특별 우표 */
  b?: ("week" | "rainbow" | "month" | "theme")[];
};
const BADGE_IDS = ["week", "rainbow", "month", "theme"] as const;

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

/**
 * 짧은 링크용 모양 (카카오톡 같은 메신저가 긴 링크의 미리 보기를 못 만들어서 줄인다):
 * [날짜 YYMMDD, 감정, 한 처방, 메모, 전하는 말, [가수, 노래, Apple Music 곡 번호], [답장: 날짜, 감정, 말]]
 * 장르는 감정에서, 노래 주소는 곡 번호에서 다시 만든다. 비어 있는 칸은 0
 */
const ymd = (d: string) => d.slice(2).replace(/-/g, "");
const unYmd = (s: unknown) => (typeof s === "string" && /^\d{6}$/.test(s) ? `20${s.slice(0, 2)}-${s.slice(2, 4)}-${s.slice(4)}` : "");
const trackId = (u?: string) => u?.match(/[?&]i=(\d+)/)?.[1] ?? u?.match(/\/song\/(?:[^/]+\/)?(\d+)/)?.[1];
const songUrl = (id: string) => `https://music.apple.com/us/song/${id}`;

export function encodePostcard(p: Postcard): string {
  const arr: unknown[] = [
    ymd(p.d),
    p.e,
    p.a,
    p.m ?? 0,
    p.t ?? 0,
    p.s ? [p.s.ar, p.s.ti ?? 0, trackId(p.s.u) ?? 0] : 0,
    p.r ? [ymd(p.r.d), p.r.e, p.r.t ?? 0] : 0,
    p.b?.length ? p.b : 0,
  ];
  while (arr.length && arr[arr.length - 1] === 0) arr.pop();
  return toB64Url(JSON.stringify(arr));
}

/** 짧은 모양을 예전 모양(키가 있는 객체)으로 바꾼다. 확인은 decodePostcard가 한다 */
function fromArray(a: unknown[]): Record<string, unknown> {
  const e = a[1] as EmotionId;
  const s = Array.isArray(a[5]) ? (a[5] as unknown[]) : null;
  const r = Array.isArray(a[6]) ? (a[6] as unknown[]) : null;
  const id = s && typeof s[2] === "string" && /^\d{1,15}$/.test(s[2]) ? s[2] : null;
  return {
    d: unYmd(a[0]),
    e,
    a: a[2],
    m: a[3] || undefined,
    t: a[4] || undefined,
    s: s ? { g: MUSIC[e]?.genre ?? "", ar: s[0], ti: s[1] || undefined, u: id ? songUrl(id) : undefined } : undefined,
    r: r ? { d: unYmd(r[0]), e: r[1], t: r[2] || undefined } : undefined,
    b: Array.isArray(a[7]) ? a[7] : undefined,
  };
}

const cut = (v: unknown, n: number) => (typeof v === "string" ? v.replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n) : undefined);

/** 링크에서 엽서를 읽는다. 모양이 이상하면 null (받은 값은 하나하나 확인한다) */
export function decodePostcard(code: string): Postcard | null {
  // 메신저를 거치며 링크 앞뒤에 글자가 붙거나(괄호·마침표·공백·쿼리) 끝이 조금 바뀌어도 열리게:
  // 먼저 그대로, 안 되면 링크에 쓰지 않는 글자를 걸러 내고 끝을 한 글자씩 줄여 가며 읽어 본다
  const tried = new Set<string>();
  let base = code;
  try {
    base = decodeURIComponent(code);
  } catch {}
  base = base.split(/[?#\s]/)[0];
  const cleanCode = base.replace(/[^A-Za-z0-9_\-+/=]/g, "");
  for (const c of [code, base, cleanCode, ...Array.from({ length: 6 }, (_, i) => cleanCode.slice(0, cleanCode.length - i - 1))]) {
    if (!c || tried.has(c)) continue;
    tried.add(c);
    const card = decodeOnce(c);
    if (card) return card;
  }
  return null;
}

function decodeOnce(code: string): Postcard | null {
  try {
    if (code.length > 2000) return null;
    const parsed = JSON.parse(fromB64Url(code.replace(/=+$/, ""))) as unknown;
    const raw = (Array.isArray(parsed) ? fromArray(parsed) : parsed) as Record<string, unknown>; // 예전에 보낸 긴 링크도 열린다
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
    const r0 = raw.r as Record<string, unknown> | undefined;
    const rd = cut(r0?.d, 10);
    const r = r0 && rd && /^\d{4}-\d{2}-\d{2}$/.test(rd) && EMOTION[r0.e as EmotionId] ? { d: rd, e: r0.e as EmotionId, t: cut(r0.t, POSTCARD_MSG_MAX) || undefined } : undefined;
    const out: Postcard = { d, e, a, m: cut(raw.m, 120) || undefined, t: cut(raw.t, POSTCARD_MSG_MAX) || undefined, s };
    if (r) out.r = r;
    const bs = Array.isArray(raw.b) ? (raw.b.filter((x) => (BADGE_IDS as readonly unknown[]).includes(x)) as Postcard["b"]) : [];
    if (bs && bs.length) out.b = [...new Set(bs)].slice(0, 4);
    return out;
  } catch {
    return null;
  }
}

/** 답장할 엽서: 받은 엽서에서 '답장하기'를 누르면 이 기기에 잠시 기억해 둔다 (2주) */
const REPLY_KEY = "dailyhue:reply";
export type ReplyTo = { d: string; e: EmotionId; t?: string; at: number };

export function saveReply(card: Postcard) {
  try {
    const v: ReplyTo = { d: card.d, e: card.e, t: card.t, at: Date.now() };
    window.localStorage.setItem(REPLY_KEY, JSON.stringify(v));
  } catch {}
}

export function readReply(): ReplyTo | null {
  try {
    const v = JSON.parse(window.localStorage.getItem(REPLY_KEY) ?? "null") as ReplyTo | null;
    if (!v || !EMOTION[v.e] || Date.now() - v.at > 14 * 864e5) return null;
    return v;
  } catch {
    return null;
  }
}

export function clearReply() {
  try {
    window.localStorage.removeItem(REPLY_KEY);
  } catch {}
}
