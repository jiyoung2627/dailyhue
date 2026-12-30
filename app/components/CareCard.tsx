"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { wayFor, type Activity } from "@/lib/activities";
import type { Emotion } from "@/lib/emotions";
import type { Features } from "@/lib/features";
import type { Brand, Care } from "@/lib/types";
import { gr, josa, weekLabel } from "@/lib/format";
import DoNow from "./DoNow";
import { EmptyState, ErrorState, LoadingState, SlowState } from "./States";
import { useCare } from "./useCare";

const REASON: Record<string, string> = { emotion: "오늘 감정에 맞춰", memo: "메모를 보고", plan: "이번 달 계획에서", want: "지금 필요한 쪽으로", theme: "이달의 처방 주제라서" };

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
  day,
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
  day?: string | null;
}) {
  const way = wayFor(a.id, day);
  const s = useCare(a.categoryKey);
  const care = s.status === "ok" ? s.care : null;
  useEffect(() => {
    if (care) onData(a.id, care);
  }, [care, a.id, onData]);

  const change = useWeekChange(a.categoryKey, care);

  const pickMode = f.aiMood ? emotion.pick : null;
  const shown = care ? (pickMode === "variety" && care.variety.length ? care.variety : pickMode ? care.consensus : care.brands.slice(0, 3)) : [];
  const pickLabel = a.careful
    ? "AI가 자주 언급한 곳"
    : pickMode === "variety" && care?.variety.length
      ? `AI마다 다르게 꼽은 ${a.thing}`
      : pickMode
        ? `AI들이 입을 모아 추천한 ${a.thing}`
        : `AI들이 자주 추천한 ${a.thing}`;

  return (
    <article className={done ? "care is-done" : "care"} data-care={a.id} style={{ ["--act" as string]: a.color }}>
      {/* 오늘 할 일: 처방 이름과 했어요를 한 판에 모아 눈에 먼저 들어오게 */}
      <header className="care-head">
        <span className="care-dot" aria-hidden />
        <div className="care-head-text">
          <p className="care-reason">{REASON[reason] ?? REASON.emotion}</p>
          <h3 className="care-title">{way.title}</h3>
          <p className="care-why">{way.why}</p>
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
        {/* 상태: 불러오는 중 → 4초 지나면 느린 응답 → 오류면 이유와 다시 시도, 비었으면 빈 상태 (States.tsx) */}
        {s.status === "loading" && (s.slow ? <SlowState /> : <LoadingState />)}
        {s.status === "error" && (
          <ErrorState
            message={s.error}
            action={
              <button type="button" className="link-btn" onClick={s.retry}>
                다시 시도
              </button>
            }
          />
        )}
        {care && care.brands.length === 0 && !a.careful && <EmptyState>이번 주에는 이 처방 업종의 AI 추천 데이터가 비어 있어요. 새 주가 측정되면 다시 채워져요.</EmptyState>}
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

            <Link href={`/do/${a.id}`} className="btn btn-main care-do">
              순서대로 지금 해 보기
            </Link>
            <DoNow activity={a} top={(shown[0] ?? care.brands[0])?.name ?? null} done={done} onDone={() => !done && onToggle()} />

            {change && !a.careful && (
              <div className="care-block care-change">
                <p className="care-label">지난번과 달라진 AI 추천</p>
                <p className="care-note">
                  지난번에 본 {weekLabel(change.prevWeek)}엔 AI들이{" "}
                  {change.prevSlug ? (
                    <a href={gr.brand(change.prevSlug)} target="_blank" rel="noopener noreferrer">
                      {change.prevTop}
                    </a>
                  ) : (
                    change.prevTop
                  )}
                  {josa(change.prevTop, "을/를").slice(change.prevTop.length)} 가장 많이 꼽았는데, 이번 주엔{" "}
                  {change.slug ? (
                    <a href={gr.brand(change.slug)} target="_blank" rel="noopener noreferrer">
                      {change.top}
                    </a>
                  ) : (
                    change.top
                  )}
                  {josa(change.top, "이/가").slice(change.top.length)} 가장 많아요.
                </p>
              </div>
            )}

            {!a.careful && (!!care.steady || care.friends.length > 0 || care.rising.length > 0 || care.reads.length > 0 || care.readDomains.length > 0) && (
              <details className="care-more">
                <summary>
                  AI 추천 더 보기 <small>지난 8주 흐름 · AI마다 고른 곳 · 새로 떠오른 곳 · 읽어 볼 글</small>
                </summary>
            {care.steady && care.steady.top3 > 0 && (
              <div className="care-block care-steady">
                <p className="care-label">지난 {care.steady.weeks}주 흐름</p>
                <p className="care-note">
                  {care.steady.slug ? (
                    <a href={gr.brand(care.steady.slug)} target="_blank" rel="noopener noreferrer">
                      {care.steady.name}
                    </a>
                  ) : (
                    <b>{care.steady.name}</b>
                  )}
                  {care.steady.top3 >= care.steady.weeks - 1
                    ? `${josa(care.steady.name, "은/는").slice(care.steady.name.length)} ${care.steady.weeks}주 중 ${care.steady.top3}주 동안 AI 언급 3위 안에 있었어요${care.steady.top1 ? ` (1위 ${care.steady.top1}주)` : ""}. 꾸준히 추천받는 곳이에요.`
                    : `${josa(care.steady.name, "은/는").slice(care.steady.name.length)} ${care.steady.weeks}주 중 ${care.steady.top3}주만 AI 언급 3위 안에 들었어요. 요즘 새로 뜨는 곳이에요.`}
                </p>
                <span className="steady-dots" aria-label={`주마다 순위: ${care.steady.ranks.map((r) => (r ? `${r}위` : "순위 밖")).join(", ")}`}>
                  {care.steady.ranks.map((r, i) => (
                    <i key={i} className={r === 1 ? "is-1" : r !== null && r <= 3 ? "is-3" : r !== null ? "is-in" : ""} title={r ? `${r}위` : "순위 밖"} />
                  ))}
                  <small>8주 전 → 이번 주</small>
                </span>
              </div>
            )}

                {care.friends.length > 0 && (
                  <div className="care-block">
                    <p className="care-label">AI마다 가장 많이 꼽은 곳</p>
                    <ul className="ai-picks">
                      {care.friends.map((x) => (
                        <li key={x.modelId}>
                          <span>{x.aiName}</span>
                          {x.pick && x.pickSlug ? (
                            <a href={gr.brand(x.pickSlug)} target="_blank" rel="noopener noreferrer">
                              {x.pick}
                            </a>
                          ) : (
                            <b>{x.pick ?? "기록 없음"}</b>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
            {care.rising.length > 0 && (
              <div className="care-block">
                <p className="care-label">이번 주 새로 떠오른 곳</p>
                <p className="care-note">
                  {care.rising.slice(0, 2).map((r, i) => (
                    <span key={r.slug}>
                      {i > 0 && ", "}
                      <a href={gr.brand(r.slug)} target="_blank" rel="noopener noreferrer">
                        {r.name}
                      </a>{" "}
                      ({r.previous === null ? "새로 들어옴" : `AI 언급 ${r.previous}위 → ${r.rank}위`})
                    </span>
                  ))}
                </p>
              </div>
            )}

            {(care.reads.length > 0 || care.readDomains.length > 0) && (
              <div className="care-block">
                <p className="care-label">쉬어 가며 읽어 볼 글 · AI가 참고한 이야기</p>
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

              </details>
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

/**
 * 지난번과 달라진 AI 추천: 업종마다 마지막으로 본 측정 주와 1등을 이 기기에 남겨 두고,
 * 새 주 데이터가 오면 비교해서 가장 많이 꼽힌 곳이 바뀌었는지 알려 준다 (그 주 동안 계속 보여 준다)
 */
type Seen = { week: string; top: string; slug: string | null; prevWeek?: string; prevTop?: string; prevSlug?: string | null };
function useWeekChange(key: string, care: Care | null) {
  const [change, setChange] = useState<{ prevWeek: string; prevTop: string; prevSlug: string | null; top: string; slug: string | null } | null>(null);
  useEffect(() => {
    if (!care || care.sample || !care.week || !care.brands[0]) return;
    const sk = `dailyhue:seen:${key}`;
    const top = care.brands[0];
    let seen: Seen | null = null;
    try {
      seen = JSON.parse(window.localStorage.getItem(sk) ?? "null");
    } catch {}
    let next: Seen | null = null;
    if (!seen) next = { week: care.week, top: top.name, slug: top.slug };
    else if (care.week > seen.week) next = { week: care.week, top: top.name, slug: top.slug, prevWeek: seen.week, prevTop: seen.top, prevSlug: seen.slug };
    const cur = next ?? seen;
    if (next) {
      try {
        window.localStorage.setItem(sk, JSON.stringify(next));
      } catch {}
    }
    if (cur && cur.week === care.week && cur.prevTop && cur.prevWeek && cur.prevTop !== cur.top) {
      setChange({ prevWeek: cur.prevWeek, prevTop: cur.prevTop, prevSlug: cur.prevSlug ?? null, top: cur.top, slug: cur.slug });
    }
  }, [key, care]);
  return change;
}
