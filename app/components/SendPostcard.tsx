"use client";

import { useCallback, useEffect, useState } from "react";
import type { Badge } from "@/lib/badges";
import type { DayRecord } from "@/lib/diary";
import { SpecialFace } from "./SpecialStamps";
import { EMOTION } from "@/lib/emotions";
import { dayLabel } from "@/lib/format";
import { clearReply, encodePostcard, POSTCARD_MSG_MAX, readReply, type Postcard, type ReplyTo } from "@/lib/postcard";
import Toast from "./Toast";

/** 오늘의 우표를 엽서로 보내기: 전하는 말을 적고 링크를 만들어 공유하거나 복사한다 */
export default function SendPostcard({ day, rec, specials = [] }: { day: string; rec: DayRecord; specials?: Badge[] }) {
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState("");
  const [withMemo, setWithMemo] = useState(false);
  const [withBadges, setWithBadges] = useState(true);
  const [note, setNote] = useState("");
  const closeNote = useCallback(() => setNote(""), []);
  const memo = rec.memo?.trim();
  const [reply, setReply] = useState<ReplyTo | null>(null);
  useEffect(() => setReply(readReply()), []);

  function link(): string {
    const card: Postcard = { d: day, e: rec.emotion, a: rec.done.filter((id) => rec.picks.includes(id)) };
    if (withMemo && memo) card.m = memo;
    if (msg.trim()) card.t = msg.trim().slice(0, POSTCARD_MSG_MAX);
    if (reply) card.r = { d: reply.d, e: reply.e, t: reply.t };
    if (withBadges && specials.length) card.b = specials.map((b) => b.id);
    if (rec.music) card.s = { g: rec.music.genre, ar: rec.music.artist, ti: rec.music.song?.title, u: rec.music.song?.url };
    return `${window.location.origin}/p/${encodePostcard(card)}`;
  }

  async function send() {
    const url = link();
    try {
      if (navigator.share) {
        await navigator.share({ title: "오늘의 우표 엽서", text: msg.trim() || "오늘 나는 이런 하루였어.", url });
        setNote(reply ? "답장 엽서를 보냈어요!" : "엽서를 보냈어요!");
        if (reply) {
          clearReply();
          setReply(null);
        }
        return;
      }
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setNote(reply ? "답장 엽서 링크를 복사했어요! 친구에게 붙여 넣어 보내요" : "엽서 링크를 복사했어요! 친구에게 붙여 넣어 보내요");
    } catch {
      window.prompt("이 링크를 복사해서 보내요", url);
    }
  }

  return (
    <div className="send-card">
      {!open ? (
        <button type="button" className="btn btn-main btn-big send-open" onClick={() => setOpen(true)}>
          <span className="send-ic" aria-hidden />
          {reply ? "친구에게 답장 엽서 보내기" : "친구에게 엽서로 보내기"}
        </button>
      ) : (
        <div className="send-panel">
          <p className="send-title">{reply ? "답장 엽서 보내기" : "우표 엽서 보내기"}</p>
          <p className="send-sub">
            {reply
              ? `${dayLabel(reply.d).long}에 받은 ${EMOTION[reply.e].label}의 엽서에 오늘의 우표로 답장해요.`
              : "오늘의 우표와 음악을 엽서 한 장에 담아 보내요. 받은 사람도 자기 우표를 만들어 답장할 수 있어요."}
          </p>
          <label className="send-label" htmlFor="pc-msg">
            전하고 싶은 말 (선택)
          </label>
          <textarea
            id="pc-msg"
            className="send-msg"
            rows={2}
            maxLength={POSTCARD_MSG_MAX}
            placeholder="예: 오늘 이 노래 듣고 좀 나아졌어. 너도 들어 봐"
            value={msg}
            onChange={(e) => setMsg(e.target.value)}
          />
          <p className="send-count">
            {msg.length}/{POSTCARD_MSG_MAX}
          </p>
          {memo && (
            <label className="send-check">
              <input type="checkbox" checked={withMemo} onChange={(e) => setWithMemo(e.target.checked)} /> 오늘의 한 줄 메모도 함께 보내기
            </label>
          )}
          {specials.length > 0 && (
            <label className="send-check send-badges">
              <input type="checkbox" checked={withBadges} onChange={(e) => setWithBadges(e.target.checked)} /> 받은 특별 우표도 붙이기
              <span className="send-badge-row" aria-hidden>
                {specials.map((b) => (
                  <SpecialFace key={b.id} badge={b} size="sm" />
                ))}
              </span>
            </label>
          )}
          <p className="send-privacy">엽서 내용은 링크 안에만 담기고, Daily Hue 서버에는 저장되지 않아요. 링크를 받은 사람은 누구나 볼 수 있어요.</p>
          <div className="send-actions">
            <button type="button" className="btn btn-main" onClick={send}>
              엽서 링크 보내기
            </button>
            <a className="btn btn-ghost" href={typeof window === "undefined" ? "#" : link()} target="_blank" rel="noopener noreferrer">
              미리 보기
            </a>
            <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>
              닫기
            </button>
          </div>
        </div>
      )}
      {note && <Toast onClose={closeNote}>{note}</Toast>}
    </div>
  );
}
