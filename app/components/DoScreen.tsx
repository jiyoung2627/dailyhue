"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ACTIVITY, wayFor } from "@/lib/activities";
import { readDiary, today, writeDay, DIARY_EVENT, type DayRecord } from "@/lib/diary";
import { EMOTION } from "@/lib/emotions";
import { gr } from "@/lib/format";
import { stepsFor } from "@/lib/steps";
import DoNow from "./DoNow";
import { ErrorState, LoadingState, SlowState } from "./States";
import { useCare } from "./useCare";

/**
 * 지금 해 보기 (/do/[id]): 처방 하나만 크게 띄워 실제로 해 보게 하는 화면.
 * 순서 세 가지 → 타이머나 지도·검색 버튼 → 했어요. 했어요는 오늘 기록(localStorage)에 바로 남는다.
 */
export default function DoScreen({ id }: { id: string }) {
  const a = ACTIVITY[id];
  const [day, setDay] = useState<string | null>(null);
  const [rec, setRec] = useState<DayRecord | null>(null);
  useEffect(() => {
    const d = today();
    setDay(d);
    const load = () => setRec(readDiary()[d] ?? null);
    load();
    window.addEventListener(DIARY_EVENT, load);
    window.addEventListener("storage", load);
    return () => {
      window.removeEventListener(DIARY_EVENT, load);
      window.removeEventListener("storage", load);
    };
  }, []);

  const s = useCare(a.categoryKey);
  const care = s.status === "ok" ? s.care : null;
  const top = care?.brands[0] ?? null;
  const way = wayFor(a.id, rec?.picks.includes(a.id) ? day : null);
  const steps = stepsFor(a, top?.name ?? null);
  const inToday = !!rec && rec.picks.includes(a.id);
  const done = inToday && rec!.done.includes(a.id);
  const emo = rec ? EMOTION[rec.emotion] : null;

  function markDone() {
    if (!rec || !day || !inToday) return;
    const on = !rec.done.includes(a.id);
    const next: DayRecord = { ...rec, done: on ? [...rec.done, a.id] : rec.done.filter((x) => x !== a.id), at: Date.now() };
    if (on && care) {
      next.patterns = { ...rec.patterns, [a.id]: care.brands.map((b) => Number(b.share.toFixed(3))) };
      next.agreement = { ...rec.agreement, [a.id]: Number(care.agreement.toFixed(3)) };
      next.names = { ...rec.names, [a.id]: care.brands.slice(0, 3).map((b) => b.name) };
      next.week = care.week;
    }
    writeDay(day, next);
    setRec(next);
    // 했어요를 누르면 바로 아래 '다음 처방' 버튼이 화면에 보이게
    if (on) window.setTimeout(() => document.querySelector(".doscr-next")?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 80);
  }

  // 오늘 받은 처방의 제목은 날짜마다 바뀌는 표현(wayFor)을 그대로 써서 카드·흐름·다음 버튼이 같은 이름을 쓴다
  const titleOf = (pid: string) => wayFor(pid, day).title;
  const left = inToday ? rec!.picks.filter((x) => x !== a.id && !rec!.done.includes(x)) : [];

  return (
    <main className="doscr" style={{ ["--act" as string]: a.color, ["--emo" as string]: emo?.color ?? a.color }}>
      <Link href="/" className="doscr-back">
        오늘의 처방으로 돌아가기
      </Link>

      {inToday && (
        <nav className="doscr-trail" aria-label="오늘의 처방 세 가지">
          <span className="doscr-count">
            오늘의 처방 {rec!.picks.length}가지 중 {rec!.done.filter((x) => rec!.picks.includes(x)).length}개 했어요
          </span>
          <ol>
            {rec!.picks.map((pid) => {
              const p = ACTIVITY[pid];
              if (!p) return null;
              const isDone = rec!.done.includes(pid);
              return (
                <li key={pid} className={(pid === a.id ? "is-now " : "") + (isDone ? "is-done" : "")} style={{ ["--act" as string]: p.color }}>
                  <Link href={`/do/${pid}`} aria-current={pid === a.id ? "page" : undefined}>
                    <i aria-hidden />
                    <span>{titleOf(pid)}</span>
                  </Link>
                </li>
              );
            })}
          </ol>
        </nav>
      )}

      <header className="doscr-head">
        <p className="doscr-kicker">{emo ? `오늘의 처방, ${emo.label}에 맞춰` : "처방 하나 해 보기"}</p>
        <h1>{way.title}</h1>
        <p className="doscr-why">{way.why}</p>
      </header>

      <ol className="doscr-steps" aria-label="해 보는 순서">
        {steps.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ol>

      <section className="doscr-act" aria-label="바로 하기">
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
        <DoNow activity={a} top={top?.name ?? null} done={done} onDone={() => !done && markDone()} />
        {care && care.brands.length > 0 && (
          <p className="doscr-src">
            AI들이 가장 많이 꼽은 {a.thing}:{" "}
            {care.brands.slice(0, 3).map((b, i) => (
              <span key={b.name}>
                {i > 0 && ", "}
                {b.slug ? (
                  <a href={gr.brand(b.slug)} target="_blank" rel="noopener noreferrer">
                    {b.name}
                  </a>
                ) : (
                  b.name
                )}
              </span>
            ))}
            <br />
            출처: <a href={gr.category(a.categoryKey)} target="_blank" rel="noopener noreferrer">GenRank.com &lsquo;{a.categoryName}&rsquo;</a>
          </p>
        )}
      </section>

      <footer className="doscr-foot">
        {!inToday ? (
          <p className="doscr-note">
            오늘 받은 처방에 없는 활동이라 &lsquo;했어요&rsquo;는 남지 않아요.{" "}
            <Link href="/">감정을 골라 오늘의 처방 받기</Link>
          </p>
        ) : !done ? (
          <button type="button" className="btn btn-main doscr-done" onClick={markDone}>
            했어요
          </button>
        ) : (
          <>
            <p className="doscr-note" role="status">
              오늘의 우표에 이 색이 한 방울 번졌어요.
            </p>
            {left.length > 0 ? (
              <Link href={`/do/${left[0]}`} className="btn btn-main doscr-next" style={{ ["--act" as string]: ACTIVITY[left[0]].color }}>
                <small>다음 처방</small>
                {titleOf(left[0])} 해 보기
              </Link>
            ) : (
              <Link href="/" className="btn btn-main doscr-next">
                <small>세 가지를 다 했어요</small>
                완성된 오늘의 우표 보기
              </Link>
            )}
            <div className="doscr-sub">
              {left.length > 0 && <Link href="/">오늘의 우표 먼저 보기</Link>}
              <button type="button" className="link-btn" onClick={markDone}>
                &lsquo;했어요&rsquo; 취소
              </button>
            </div>
          </>
        )}
      </footer>
    </main>
  );
}
