"use client";

import { coverSpec } from "@/lib/cover";
import { EMOTION } from "@/lib/emotions";
import { dayLabel } from "@/lib/format";
import type { Postcard } from "@/lib/postcard";
import CoverCanvas from "./CoverCanvas";
import { SpecialFace } from "./SpecialStamps";

const BADGE_TITLE = { week: "일주일 기념 우표", rainbow: "무지개 우표", month: "월간 기념 우표", theme: "이달의 주제 우표" } as const;

/** 받은 엽서: 왼쪽엔 전하는 말·그날의 한 줄·오늘의 음악, 오른쪽엔 그날의 우표와 소인 */
export default function PostcardView({ card }: { card: Postcard }) {
  const e = EMOTION[card.e];
  const label = dayLabel(card.d);
  const spec = coverSpec(card.e, card.a, card.a);
  const text = {
    kicker: "그날의 우표",
    date: label.date,
    weekday: label.weekday,
    emotion: e.label,
    line: card.a.length ? `처방 ${card.a.length}개를 했어요` : "",
    foot: "데이터 출처: GenRank.com",
    memo: card.m,
    music: card.s ? { genre: card.s.g, artist: card.s.ar, song: card.s.ti } : null,
  };
  return (
    <article className="postcard" style={{ ["--emo" as string]: e.color }}>
      <div className="pc-side">
        <p className="pc-kicker">{card.r ? "답장 엽서가 도착했어요" : "우표 엽서가 도착했어요"}</p>
        <h1 className="pc-title">{label.long}의 하루</h1>
        {card.r && (
          <p className="pc-replyto" style={{ ["--emo2" as string]: EMOTION[card.r.e].color }}>
            <i className="pc-drop pc-drop2" aria-hidden />
            {dayLabel(card.r.d).long}, {EMOTION[card.r.e].label}의 색으로 보냈던 엽서에 대한 답장이에요
            {card.r.t && <> &mdash; &ldquo;{card.r.t}&rdquo;</>}
          </p>
        )}
        {card.t && <p className="pc-msg">{card.t}</p>}
        <dl className="pc-lines">
          <div>
            <dt>그날의 마음</dt>
            <dd>
              <i className="pc-drop" aria-hidden /> {e.label}
            </dd>
          </div>
          {card.m && (
            <div>
              <dt>그날의 한 줄</dt>
              <dd>&ldquo;{card.m}&rdquo;</dd>
            </div>
          )}
          {card.s && (
            <div>
              <dt>오늘의 음악 · {card.s.g}</dt>
              <dd>
                {card.s.ti ? `${card.s.ti} — ` : ""}
                {card.s.ar.replace(/\s*\([^)]*\)$/, "")}
                {card.s.u && (
                  <>
                    {" "}
                    <a className="music-play" href={card.s.u} target="_blank" rel="noopener noreferrer">
                      ♪ Apple Music에서 듣기
                    </a>
                  </>
                )}
              </dd>
            </div>
          )}
        </dl>
        {card.b && card.b.length > 0 && (
          <div className="pc-badges">
            <p>함께 붙인 특별 우표</p>
            <ul>
              {card.b.map((id) => (
                <li key={id}>
                  <SpecialFace badge={{ id, title: BADGE_TITLE[id] }} size="sm" />
                  <small>{BADGE_TITLE[id]}</small>
                </li>
              ))}
            </ul>
          </div>
        )}
        <p className="pc-src">
          처방 데이터 출처: <a href="https://www.genrank.com/ko-kr" target="_blank" rel="noopener noreferrer">GenRank.com</a>
          {card.s?.u && <> · 노래 정보: Apple Music</>}
        </p>
      </div>
      <div className="pc-stamp">
        <svg className="postmark pc-postmark" viewBox="0 0 120 120" aria-hidden>
          <defs>
            <path id="pc-ring" d="M60 60 m-41 0 a41 41 0 1 1 82 0 a41 41 0 1 1 -82 0" />
          </defs>
          <circle cx="60" cy="60" r="52" fill="none" strokeWidth="2.4" />
          <circle cx="60" cy="60" r="31" fill="none" strokeWidth="1.4" />
          <text className="pm-ring">
            <textPath href="#pc-ring" startOffset="0">
              DAILY HUE · {card.d.replace(/-/g, ".")} · DAILY HUE ·
            </textPath>
          </text>
          <text className="pm-date" x="60" y="66" textAnchor="middle">
            {label.date}
          </text>
        </svg>
        <CoverCanvas spec={spec} text={text} animate={false} actions={false} />
      </div>
    </article>
  );
}
