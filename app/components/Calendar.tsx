"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ACTIVITY, wayFor } from "@/lib/activities";
import { coverSpec } from "@/lib/cover";
import { demoMonth } from "@/lib/demo";
import { encodePostcard } from "@/lib/postcard";
import { addDays, today, writeMany } from "@/lib/diary";
import { EMOTION } from "@/lib/emotions";
import { dayLabel, gr } from "@/lib/format";
import { nextMonth, prevMonth, reviewMonth } from "@/lib/month";
import type { Care } from "@/lib/types";
import CoverCanvas from "./CoverCanvas";
import MiniStamp from "./MiniStamp";
import Toast from "./Toast";
import SpecialStamps from "./SpecialStamps";
import { computeBadges } from "@/lib/badges";
import MonthCanvas from "./MonthCanvas";
import { loadCare } from "./useCare";
import { useDiary } from "./useDiary";
import { useFeatures } from "./useFeatures";

const WEEK = ["일", "월", "화", "수", "목", "금", "토"];

function readPlan(month: string): string[] {
  try {
    return JSON.parse(window.localStorage.getItem(`dailyhue:plan:${month}`) ?? "[]");
  } catch {
    return [];
  }
}

export default function Calendar() {
  const { diary, ready } = useDiary();
  const f = useFeatures();
  const [now, setNow] = useState<string | null>(null);
  const [month, setMonth] = useState<string | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const [saved, setSaved] = useState<string[]>([]);
  const [planToast, setPlanToast] = useState(false);
  const closePlanToast = useCallback(() => setPlanToast(false), []);
  const [aiNotes, setAiNotes] = useState<Record<string, Care>>({});

  useEffect(() => {
    const t = today();
    setNow(t);
    setMonth(t.slice(0, 7));
  }, []);
  useEffect(() => {
    if (month) setSaved(readPlan(nextMonth(month)));
  }, [month]);

  const review = useMemo(() => (month ? reviewMonth(diary, month) : null), [diary, month]);
  // 처음엔 이달의 가장 최근 우표를 펼쳐 둔다 (오른쪽이 비어 있지 않게)
  useEffect(() => {
    if (!review || sel) return;
    const last = [...review.days].sort((a, b) => b.day.localeCompare(a.day))[0];
    if (last) setSel(last.day);
  }, [review, sel]);

  // 내 한 달과 AI의 한 달: 자주 한 활동의 업종에서 AI 추천이 어떻게 바뀌었나
  useEffect(() => {
    if (!review || !f.monthAi) return;
    for (const o of review.often) {
      const a = ACTIVITY[o.id];
      if (!a || aiNotes[o.id]) continue;
      loadCare(a.categoryKey)
        .then((c) => setAiNotes((n) => ({ ...n, [o.id]: c })))
        .catch(() => {});
    }
  }, [review, f.monthAi, aiNotes]);

  // 첫 화면 '예시로 둘러보기'로 들어오면: 이번 달을 예시 기록으로 채우고, 받은 엽서 예시도 보여 준다
  const [tour, setTour] = useState(false);
  useEffect(() => {
    if (!ready || !month || !now) return;
    if (new URLSearchParams(window.location.search).get("demo") !== "1") return;
    window.history.replaceState(null, "", window.location.pathname);
    writeMany((d) => ({ ...demoMonth(month, now), ...d }));
    setTour(true);
    window.setTimeout(() => document.querySelector(".review")?.scrollIntoView({ behavior: "smooth" }), 700);
  }, [ready, month, now]);
  const samplePostcard = now
    ? `/p/${encodePostcard({ d: now, e: "calm", a: ["tea", "journal"], t: "(예시) 어제 엽서 고마워. 오늘은 차 한 잔 하면서 좀 쉬었어", r: { d: addDays(now, -1), e: "tired", t: "(예시) 요즘 너무 지친다" } })}`
    : "/";

  if (!month || !now || !review) return <p className="muted">달력을 불러오는 중…</p>;

  const [y, m] = month.split("-").map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const first = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
  const hasDemo = review.days.some((d) => diary[d.day]?.demo);
  const selRec = sel ? diary[sel] : null;
  const next = nextMonth(month);
  const planSaved = review.plan.length > 0 && review.plan.every((id) => saved.includes(id));

  return (
    <div className="cal">
      {(tour || hasDemo) && (
        <div className="tour">
          <p className="tour-title">예시 기록으로 채운 한 달이에요</p>
          <p className="tour-sub">
            며칠을 써야 보이는 기능을 미리 둘러보세요. 아래 &lsquo;한 달 돌아보기&rsquo;에서 나에게 잘 맞았던 처방과 다음 달 처방을, 엽서 예시에서 친구와 우표를 주고받는 모습을 볼 수 있어요.
            예시 기록은 지어낸 것이고 GenRank.com 데이터가 아니에요.
          </p>
          <div className="tour-actions">
            <button type="button" className="btn btn-soft" onClick={() => document.querySelector(".review")?.scrollIntoView({ behavior: "smooth" })}>
              한 달 돌아보기로
            </button>
            <a className="btn btn-soft" href={samplePostcard} target="_blank" rel="noopener noreferrer">
              받은 답장 엽서 예시
            </a>
            <Link href="/" className="btn btn-main">
              내 오늘의 우표 만들기
            </Link>
          </div>
        </div>
      )}
      <div className="cal-head">
        <div>
          <p className="cares-kicker">이번 달</p>
          <h1 className="cares-title">
            {y}년 {m}월의 팔레트
          </h1>
        </div>
        <div className="cal-nav">
          <button type="button" className="btn btn-soft" onClick={() => (setMonth(prevMonth(month)), setSel(null))} aria-label="지난달">
            ← 지난달
          </button>
          <button type="button" className="btn btn-soft" disabled={next > now.slice(0, 7)} onClick={() => (setMonth(next), setSel(null))} aria-label="다음 달">
            다음 달 →
          </button>
        </div>
      </div>

      <div className="cal-grid-wrap">
        <div className="cal-grid" role="grid" aria-label={`${y}년 ${m}월`}>
          {WEEK.map((w) => (
            <div key={w} className="cal-w" role="columnheader">
              {w}
            </div>
          ))}
          {Array.from({ length: first }, (_, i) => (
            <div key={`b${i}`} className="cal-blank" />
          ))}
          {Array.from({ length: last }, (_, i) => {
            const day = `${month}-${String(i + 1).padStart(2, "0")}`;
            const d = review.days.find((x) => x.day === day);
            const future = day > now;
            return (
              <button
                key={day}
                type="button"
                role="gridcell"
                className={`cal-day${d ? " has" : ""}${day === now ? " is-today" : ""}${sel === day ? " is-sel" : ""}`}
                style={d ? { ["--day" as string]: d.color } : undefined}
                disabled={!d && future}
                aria-label={`${i + 1}일${d ? `, ${EMOTION[d.emotion].label}, 처방 ${d.picks}개 중 ${d.done}개` : future ? "" : ", 기록 없음"}`}
                onClick={() => (d ? setSel(day) : day === now ? (window.location.href = "/") : null)}
              >
                {diary[day] && <MiniStamp rec={diary[day]} />}
                <span className="cal-n">{i + 1}</span>
              </button>
            );
          })}
        </div>

        {!selRec && (
          <div className="cal-sel cal-sel-empty">
            <span className="tomorrow-drop" aria-hidden />
            <p className="cal-sel-title">{m}월의 우표첩이 아직 비어 있어요</p>
            <p className="muted">오늘의 감정을 고르고 처방을 해 보면, 첫 우표가 여기에 붙어요.</p>
            <Link href="/" className="btn btn-main">
              오늘의 마음 고르기
            </Link>
          </div>
        )}
        {selRec && sel && (
          <div className="cal-sel">
            <div className="cal-sel-cover">
              <CoverCanvas
                spec={coverSpec(selRec.emotion, selRec.picks, selRec.done, { patterns: selRec.patterns, agreement: selRec.agreement })}
                text={{
                  kicker: "그날의 우표",
                  date: dayLabel(sel).date,
                  weekday: dayLabel(sel).weekday,
                  emotion: EMOTION[selRec.emotion].label,
                  line: `처방 ${selRec.picks.length}개 중 ${selRec.done.length}개를 했어요`,
                  foot: "데이터 출처: GenRank.com",
                  memo: selRec.memo?.trim() || undefined,
                  music: selRec.music ? { genre: selRec.music.genre, artist: selRec.music.artist, song: selRec.music.song?.title } : null,
                  theme: selRec.theme ?? null,
                }}
                animate={false}
                fileName={`오늘의 우표 ${sel}.png`}
              />
            </div>
            <div>
              <h2 className="cal-sel-title">{dayLabel(sel).long}</h2>
              {selRec.memo && <p className="cal-memo">&ldquo;{selRec.memo}&rdquo;</p>}
              <ul className="cal-acts">
                {selRec.picks.map((id) =>
                  ACTIVITY[id] ? (
                    <li key={id} className={selRec.done.includes(id) ? "on" : ""} style={{ ["--act" as string]: ACTIVITY[id].color }}>
                      <span className="cal-act-drop" aria-hidden />
                      <span className="cal-act-title">{wayFor(id, sel).title}</span>
                      {selRec.done.includes(id) ? (
                        <span className="cal-act-done" aria-label="했어요" />
                      ) : (
                        <span className="cal-act-skip">못 했어요</span>
                      )}
                    </li>
                  ) : null,
                )}
              </ul>
              {selRec.demo && <p className="muted">예시로 채운 기록이에요.</p>}
            </div>
          </div>
        )}
      </div>

      {ready && review.days.length === 0 && (
        <div className="cal-empty">
          <p>
            아직 이번 달 기록이 없어요. <Link href="/">오늘의 감정</Link>을 고르면 첫 우표가 생겨요.
          </p>
          <button type="button" className="btn btn-soft" onClick={() => writeMany((d) => ({ ...demoMonth(month, now), ...d }))}>
            예시 기록으로 한 달 채워 보기
          </button>
        </div>
      )}

      {review.days.length > 0 && (
        <section className="review" aria-labelledby="review-title">
          <div className="review-head">
            <span className="review-drops" aria-hidden>
              <i />
              <i />
              <i />
            </span>
            <p className="review-kicker">한 달 돌아보기</p>
            <h2 id="review-title" className="review-title">
              {m}월 돌아보기
            </h2>
            <p className="review-sub">한 달 동안 모인 마음의 색을 돌아보고, 다음 달 처방을 준비해요.</p>
          </div>

          <SpecialStamps badges={computeBadges(diary, month)} title={`${m}월의 특별 우표`} />

          <div className="review-top">
            <MonthCanvas review={review} />
            <div className="review-card review-stats">
              <div className="stat-row">
                <div className="stat">
                  <b>{review.days.length}일</b>
                  <span>기록한 날</span>
                </div>
                <div className="stat">
                  <b>{review.doneTotal}번</b>
                  <span>해 본 처방</span>
                </div>
                <div className="stat">
                  <b>{review.topEmotion ? EMOTION[review.topEmotion].label : "-"}</b>
                  <span>가장 많던 마음</span>
                </div>
              </div>
              <h3>어떤 마음이 많았나요</h3>
              <div className="strip" role="img" aria-label={review.counts.map((c) => `${EMOTION[c.emotion].label} ${c.days}일`).join(", ")}>
                {review.counts.map((c) => (
                  <span key={c.emotion} style={{ flex: c.days, background: EMOTION[c.emotion].color }} title={`${EMOTION[c.emotion].label} ${c.days}일`} />
                ))}
              </div>
              <ul className="emo-chips">
                {review.counts.map((c) => (
                  <li key={c.emotion} style={{ ["--emo" as string]: EMOTION[c.emotion].color }}>
                    <i aria-hidden />
                    {EMOTION[c.emotion].label} <small>{c.days}일</small>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="review-cards">
            <div className="review-card">
              <h3>나에게 잘 맞았던 처방</h3>
              <p className="review-card-sub">해 보니 좋았다고 답했거나, 한 다음 날 기분이 나아졌던 처방이에요.</p>
              {review.helpful.length ? (
                <ul className="drops">
                  {review.helpful.map((h) => (
                    <li key={h.id} style={{ ["--act" as string]: ACTIVITY[h.id].color }}>
                      <i aria-hidden />
                      <div>
                        <b>{ACTIVITY[h.id].title}</b>
                        <span>
                          {h.liked > 0 ? `해 보니 좋았다고 답했어요 · ${h.liked}번` : `다음 날 ${h.lift >= 1 ? "많이" : "조금"} 가벼워졌어요 · ${h.times}번`}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="muted small">처방을 한 다음 날도 기록하면, 기분이 나아졌던 처방을 찾아 드려요.</p>
              )}
            </div>

            {f.monthAi && review.often.length > 0 && (
              <div className="review-card">
                <h3>내 한 달과 AI의 한 달</h3>
                <p className="review-card-sub">자주 한 처방에서 AI 추천은 어떻게 바뀌었을까요.</p>
                <ul className="drops">
                  {review.often.map((o) => {
                    const a = ACTIVITY[o.id];
                    const c = aiNotes[o.id];
                    const r = c?.rising[0];
                    return (
                      <li key={o.id} style={{ ["--act" as string]: a.color }}>
                        <i aria-hidden />
                        <div>
                          <b>
                            {a.title} <small>{o.times}번</small>
                          </b>
                          <span>
                            {!c ? (
                              "AI 추천을 불러오는 중…"
                            ) : r ? (
                              <>
                                새로 떠오른 곳:{" "}
                                <a href={gr.brand(r.slug)} target="_blank" rel="noopener noreferrer">
                                  {r.name}
                                </a>{" "}
                                ({r.previous === null ? "새로 들어옴" : `${r.previous}위 → ${r.rank}위`})
                              </>
                            ) : (
                              `AI들은 여전히 ${c.brands[0]?.name ?? "같은 곳"}을 가장 많이 꼽아요`
                            )}
                          </span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            <div className="review-card review-plan">
              <h3>{Number(next.slice(5))}월 처방</h3>
              <p className="review-card-sub">
                {review.helpful.length ? "잘 맞았던 처방을 이어 가고, " : ""}
                {review.topEmotion ? `${EMOTION[review.topEmotion].label}의 날을 위한 처방을 더했어요.` : "다음 달에 더 자주 만나요."}
              </p>
              <ul className="drops">
                {review.plan.map((id) => (
                  <li key={id} style={{ ["--act" as string]: ACTIVITY[id].color }}>
                    <i aria-hidden />
                    <div>
                      <Link href={`/a/${id}`}>{ACTIVITY[id].title}</Link>
                      <span>{ACTIVITY[id].why}</span>
                    </div>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                className="btn btn-main review-plan-btn"
                disabled={planSaved}
                onClick={() => {
                  try {
                    window.localStorage.setItem(`dailyhue:plan:${next}`, JSON.stringify(review.plan));
                  } catch {}
                  setSaved(review.plan);
                  setPlanToast(true);
                }}
              >
                {planSaved ? `${Number(next.slice(5))}월 처방에 넣었어요` : `${Number(next.slice(5))}월 처방에 넣기`}
              </button>
            </div>
          </div>

          {hasDemo && (
            <button type="button" className="link-btn" onClick={() => writeMany((d) => Object.fromEntries(Object.entries(d).filter(([, r]) => !r.demo)))}>
              예시 기록 지우기
            </button>
          )}
        </section>
      )}
      {planToast && next && (
        <Toast onClose={closePlanToast}>
          넣기를 완료했어요! 이제 {Number(next.slice(5))}월에는 이 처방들이 자주 나와요
        </Toast>
      )}
    </div>
  );
}
