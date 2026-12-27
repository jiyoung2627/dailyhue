"use client";

import Link from "next/link";
import { useEffect } from "react";
import type { Activity } from "@/lib/activities";
import type { Emotion } from "@/lib/emotions";
import type { Features } from "@/lib/features";
import { closestQuestion } from "@/lib/prescribe";
import type { Brand, Care } from "@/lib/types";
import { gr, josa, weekLabel } from "@/lib/format";
import { useCare } from "./useCare";

const REASON: Record<string, string> = { emotion: "오늘 감정에 맞춰", memo: "메모를 보고", plan: "이번 달 계획에서" };

function Names({ list }: { list: Brand[] }) {
  return (
    <ul className="names">
      {list.map((b) => (
        <li key={b.name}>
          <a href={b.slug ? gr.brand(b.slug) : undefined} target="_blank" rel="noopener noreferrer" className="name-chip">
            {b.name}
          </a>
        </li>
      ))}
    </ul>
  );
}

export default function CareCard({
  activity: a,
  emotion,
  memo,
  reason,
  done,
  onToggle,
  onData,
  features: f,
  friend,
  onFriend,
}: {
  activity: Activity;
  emotion: Emotion;
  memo: string;
  reason: string;
  done: boolean;
  onToggle: () => void;
  onData: (id: string, care: Care) => void;
  features: Features;
  friend: string | null;
  onFriend: (modelId: string) => void;
}) {
  const s = useCare(a.categoryKey);
  const care = s.status === "ok" ? s.care : null;
  useEffect(() => {
    if (care) onData(a.id, care);
  }, [care, a.id, onData]);

  const pickMode = f.aiMood ? emotion.pick : null;
  const shown = care ? (pickMode === "variety" && care.variety.length ? care.variety : pickMode ? care.consensus : care.brands.slice(0, 3)) : [];
  const pickLabel = a.careful
    ? "AI가 자주 언급한 곳"
    : pickMode === "variety" && care?.variety.length
      ? `AI마다 다르게 꼽은 ${a.thing}`
      : pickMode
        ? `AI들이 입을 모아 추천한 ${a.thing}`
        : `AI들이 자주 추천한 ${a.thing}`;
  const q = care && f.memoQuestion ? closestQuestion(memo, care.questions) : null;
  const fr = care && f.aiFriend ? (care.friends.find((x) => x.modelId === friend) ?? null) : null;

  return (
    <article className={done ? "care is-done" : "care"} style={{ ["--act" as string]: a.color }}>
      {/* 오늘 할 일: 처방 이름과 했어요를 한 판에 모아 눈에 먼저 들어오게 */}
      <header className="care-head">
        <span className="care-dot" aria-hidden />
        <div className="care-head-text">
          <p className="care-reason">{REASON[reason] ?? REASON.emotion}</p>
          <h3 className="care-title">{a.title}</h3>
          <p className="care-why">{a.why}</p>
        </div>
        <button type="button" className="done-btn" aria-pressed={done} onClick={onToggle}>
          <span className="done-box" aria-hidden />
          {done ? "했어요!" : "했어요"}
        </button>
      </header>
      {done && <p className="care-done-note">우표에 이 색이 한 방울 번졌어요</p>}

      {/* 참고: GenRank 데이터로 본 이 처방 */}
      <p className="care-data-title">AI들은 이렇게 말했어요 · GenRank.com 데이터</p>
      <div className="care-data" aria-live="polite">
        {s.status === "loading" && (
          <div className="care-loading" role="status">
            <span className="skel" />
            <span className="skel short" />
            <small>{s.slow ? "조금 오래 걸리고 있어요. GenRank.com에서 AI 추천을 받아 오는 중이에요…" : "AI 추천을 불러오는 중…"}</small>
          </div>
        )}
        {s.status === "error" && (
          <p className="care-error">
            {s.error}{" "}
            <button type="button" className="link-btn" onClick={s.retry}>
              다시 시도
            </button>
          </p>
        )}
        {care && (
          <>
            {shown.length > 0 && (
              <div className="care-block">
                <p className="care-label">{pickLabel}</p>
                <Names list={shown} />
                {care.aiCount > 0 && !a.careful && (
                  <p className="care-note">
                    {pickMode === "variety" && care.variety.length
                      ? `AI ${care.aiCount}곳 중 한두 곳만 가장 많이 꼽은 곳이에요. 새로운 걸 만나 보기 좋아요`
                      : care.agreement >= 0.5
                      ? `AI ${care.aiCount}곳 중 ${Math.round(care.agreement * care.aiCount)}곳이 같은 곳을 가장 많이 꼽았어요`
                      : `AI ${care.aiCount}곳의 의견이 엇갈렸어요. 골라 보는 재미가 있어요`}
                  </p>
                )}
                {a.careful && <p className="care-note">가까운 정신건강복지센터나 정신건강 위기상담전화(1577-0199)에서도 무료로 상담할 수 있어요.</p>}
              </div>
            )}

            {f.aiFriend && care.friends.length > 0 && !a.careful && (
              <div className="care-block">
                <p className="care-label">오늘의 AI 친구에게 물어보면</p>
                <div className="friends" role="group" aria-label="AI 고르기">
                  {care.friends.map((x) => (
                    <button key={x.modelId} type="button" className="friend" aria-pressed={x.modelId === friend} onClick={() => onFriend(x.modelId)}>
                      {x.aiName}
                    </button>
                  ))}
                </div>
                {fr && (
                  <p className="care-note">
                    {josa(fr.aiName, "은/는")} {fr.pick ? <b>{josa(fr.pick, "을/를")}</b> : "아직 고른 곳이 없어요"}
                    {fr.pick ? " 가장 많이 꼽았어요" : ""}
                  </p>
                )}
              </div>
            )}

            {f.rising && care.rising.length > 0 && !a.careful && (
              <div className="care-block">
                <p className="care-label">이번 주 새로 떠오른 곳</p>
                <p className="care-note">
                  {care.rising.slice(0, 2).map((r, i) => (
                    <span key={r.slug}>
                      {i > 0 && ", "}
                      <a href={gr.brand(r.slug)} target="_blank" rel="noopener noreferrer">
                        {r.name}
                      </a>{" "}
                      ({r.previous === null ? "새로 들어옴" : `${r.previous}위 → ${r.rank}위`})
                    </span>
                  ))}
                </p>
              </div>
            )}

            {q && (
              <div className="care-block">
                <p className="care-label">{memo.trim() && q.score > 0.2 ? "내 메모와 닮은, 사람들이 AI에게 실제로 한 질문" : "사람들이 AI에게 실제로 한 질문"}</p>
                <a className="care-q" href={gr.question(q.q.slug)} target="_blank" rel="noopener noreferrer">
                  &ldquo;{q.q.text}&rdquo;
                </a>
              </div>
            )}

            {f.reads && (care.reads.length > 0 || care.readDomains.length > 0) && (
              <div className="care-block">
                <p className="care-label">오늘 읽어 볼 글 (AI가 답할 때 참고한 글)</p>
                {care.reads.length > 0 ? (
                  <a className="care-read" href={care.reads[0].url} target="_blank" rel="noopener noreferrer">
                    {care.reads[0].title}
                    <small>{care.reads[0].domain}</small>
                  </a>
                ) : (
                  <p className="care-note">AI가 자주 참고한 곳: {care.readDomains.slice(0, 3).join(", ")}</p>
                )}
              </div>
            )}

            <p className="care-src">
              출처: <a href={gr.category(a.categoryKey)} target="_blank" rel="noopener noreferrer">GenRank.com &lsquo;{a.categoryName}&rsquo;</a>
              {care.week && <> · {weekLabel(care.week)} 데이터</>}
              {care.sample && <b className="sample-tag"> 샘플 데이터</b>} ·{" "}
              <Link href={`/a/${a.id}`}>자세히</Link>
            </p>
          </>
        )}
      </div>

    </article>
  );
}
