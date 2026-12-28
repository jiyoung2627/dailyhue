"use client";

import { useEffect, useRef, useState } from "react";
import type { Activity } from "@/lib/activities";

/**
 * '바로 하기': 처방을 받은 자리에서 바로 실제 행동으로 이어지게 한다.
 * 장소는 지도에서 찾기, 작품은 바로 보기, 물건은 살펴보기, 혼자 하는 일은 그 자리에서 타이머.
 * 검색어는 GenRank.com에서 AI들이 가장 많이 꼽은 이름을 그대로 쓴다.
 */
const TIMER: Record<string, { min: number; label: string }> = {
  meditation: { min: 5, label: "5분 명상 타이머" },
  journal: { min: 3, label: "3분 적기 타이머" },
  drawing: { min: 10, label: "10분 그리기 타이머" },
  massage: { min: 5, label: "5분 근육 풀기 타이머" },
  sleep: { min: 10, label: "10분 잠들 준비 타이머" },
};

type Go = { label: string; hint: string; href: string };

const naver = (q: string) => `https://search.naver.com/search.naver?query=${encodeURIComponent(q)}`;
const map = (q: string) => `https://map.naver.com/p/search/${encodeURIComponent(q)}`;
const shop = (q: string) => `https://search.shopping.naver.com/search/all?query=${encodeURIComponent(q)}`;

export function goFor(a: Activity, top: string | null): Go | null {
  const k = a.categoryKey;
  const q = top ?? a.thing;
  if (a.id === "counseling") return { label: "가까운 상담 기관 찾기", hint: "네이버 지도에서 정신건강복지센터 찾기", href: map("정신건강복지센터") };
  if (k.startsWith("places-") || k.startsWith("services-fitness") || k === "services-beauty-spa" || k === "services-events-florists" || k === "activities-social")
    return { label: "근처에서 찾기", hint: `네이버 지도에서 '${q}' 찾기`, href: map(q) };
  if (k === "content-podcasts") return { label: "들어 보기", hint: `'${q}' 찾아보기`, href: naver(`${q} 팟캐스트`) };
  if (k === "content-recipes") return { label: "레시피 보기", hint: `'${q}' 레시피 찾아보기`, href: naver(`${q} 레시피`) };
  if (k === "content-manga" || k === "content-webnovels" || k === "software-entertainment-webtoon") return { label: "읽으러 가기", hint: `'${q}' 찾아보기`, href: naver(q) };
  if (k.startsWith("content-")) return { label: "바로 보기", hint: `'${q}' 찾아보기`, href: naver(q) };
  if (k === "animals-cats") return { label: "고양이 사진 보기", hint: `'${q}' 사진 보기`, href: `https://search.naver.com/search.naver?where=image&query=${encodeURIComponent(q)}` };
  if (k === "services-travel-booking") return { label: "여행지 둘러보기", hint: `'${q}'에서 둘러보기`, href: naver(q) };
  if (k.startsWith("products-") || k === "animals-plants") return { label: "살펴보기", hint: `네이버 쇼핑에서 '${q}' 보기`, href: shop(q) };
  return { label: "찾아보기", hint: `'${q}' 찾아보기`, href: naver(q) };
}

export default function DoNow({ activity: a, top, done, onDone }: { activity: Activity; top: string | null; done: boolean; onDone: () => void }) {
  const timer = TIMER[a.id];
  const go = goFor(a, top);
  return (
    <div className="do-now">
      {timer && <Timer min={timer.min} label={timer.label} done={done} onDone={onDone} />}
      {go && (
        <a className="btn btn-ghost do-go" href={go.href} target="_blank" rel="noopener noreferrer" title={go.hint}>
          <span className={go.label.includes("근처") || go.label.includes("기관") ? "do-ic do-ic-pin" : "do-ic do-ic-arrow"} aria-hidden />
          {go.label}
          <small>{go.hint}</small>
        </a>
      )}
    </div>
  );
}

function Timer({ min, label, done, onDone }: { min: number; label: string; done: boolean; onDone: () => void }) {
  const [left, setLeft] = useState<number | null>(null);
  const [run, setRun] = useState(false);
  const end = useRef(0);
  useEffect(() => {
    if (!run) return;
    const id = window.setInterval(() => {
      const s = Math.max(0, Math.round((end.current - Date.now()) / 1000));
      setLeft(s);
      if (s === 0) setRun(false);
    }, 250);
    return () => clearInterval(id);
  }, [run]);
  const start = () => {
    end.current = Date.now() + (left && left > 0 ? left : min * 60) * 1000;
    setLeft(Math.round((end.current - Date.now()) / 1000));
    setRun(true);
  };
  if (left === 0)
    return (
      <div className="do-timer is-end" role="status">
        <span>다 했어요! 수고했어요.</span>
        {!done && (
          <button type="button" className="btn btn-main do-done" onClick={onDone}>
            했어요 누르기
          </button>
        )}
        <button type="button" className="link-btn" onClick={() => setLeft(null)}>
          다시
        </button>
      </div>
    );
  if (left === null)
    return (
      <button type="button" className="btn btn-ghost do-go" onClick={start}>
        <span className="do-ic do-ic-clock" aria-hidden />
        {label}
        <small>지금 바로 이 자리에서 해 봐요</small>
      </button>
    );
  const mm = Math.floor(left / 60);
  const ss = String(left % 60).padStart(2, "0");
  return (
    <div className="do-timer" role="timer" aria-live="off">
      <b>
        {mm}:{ss}
      </b>
      <span className="do-bar" aria-hidden>
        <i style={{ width: `${100 - (left / (min * 60)) * 100}%` }} />
      </span>
      {run ? (
        <button type="button" className="link-btn" onClick={() => setRun(false)}>
          잠깐 멈추기
        </button>
      ) : (
        <button type="button" className="link-btn" onClick={start}>
          이어 하기
        </button>
      )}
      <button type="button" className="link-btn" onClick={() => { setRun(false); setLeft(null); }}>
        그만
      </button>
    </div>
  );
}
