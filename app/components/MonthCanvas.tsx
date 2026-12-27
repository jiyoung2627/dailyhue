"use client";

import { useEffect, useRef, useState } from "react";
import type { MonthReview } from "@/lib/month";
import { EMOTION } from "@/lib/emotions";

const SERIF = '"Pretendard Variable", Pretendard, system-ui, sans-serif';
const SANS = '"Pretendard Variable", Pretendard, system-ui, sans-serif'; // 본문 글꼴

/** 이달의 팔레트: 날마다의 표지 색이 모여 한 장이 된다 */
function draw(ctx: CanvasRenderingContext2D, r: MonthReview, w: number, h: number) {
  ctx.clearRect(0, 0, w, h);
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, "#F6F0FF");
  bg.addColorStop(1, "#FFF1F5");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  const pad = w * 0.08;
  const [y, m] = r.month.split("-").map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const first = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
  const cols = 7;
  const gap = w * 0.012;
  const cell = (w - pad * 2 - gap * (cols - 1)) / cols;
  const top = h * 0.3;
  const byDay = new Map(r.days.map((d) => [Number(d.day.slice(8)), d]));
  for (let d = 1; d <= last; d++) {
    const i = first + d - 1;
    const x = pad + (i % cols) * (cell + gap);
    const yy = top + Math.floor(i / cols) * (cell + gap);
    const rec = byDay.get(d);
    ctx.fillStyle = rec ? rec.color : "rgba(120,100,170,0.08)";
    ctx.beginPath();
    ctx.roundRect(x, yy, cell, cell, cell * 0.18);
    ctx.fill();
  }
  ctx.fillStyle = "rgba(58,53,80,0.6)";
  ctx.font = `700 ${w * 0.036}px ${SANS}`;
  ctx.fillText("이달의 팔레트", pad, pad + w * 0.03);
  ctx.fillStyle = "#3a3550";
  ctx.font = `800 ${w * 0.15}px ${SERIF}`;
  ctx.fillText(`${y}.${String(m).padStart(2, "0")}`, pad - w * 0.006, pad + w * 0.2);
  ctx.font = `400 ${w * 0.038}px ${SANS}`;
  ctx.fillStyle = "rgba(58,53,80,0.8)";
  const line = r.topEmotion
    ? `가장 많았던 마음: ${EMOTION[r.topEmotion].label} · 기록 ${r.days.length}일 · 처방 ${r.doneTotal}번`
    : "아직 기록이 없어요";
  ctx.fillText(line, pad, h - pad);
}

export default function MonthCanvas({ review }: { review: MonthReview }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [note, setNote] = useState("");
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const paint = () => {
      const rect = c.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      c.width = Math.round(rect.width * dpr);
      c.height = Math.round(rect.height * dpr);
      const ctx = c.getContext("2d");
      if (ctx) draw(ctx, review, c.width, c.height);
    };
    document.fonts?.ready.then(paint);
    const ro = new ResizeObserver(paint);
    ro.observe(c);
    return () => ro.disconnect();
  }, [review]);

  function save() {
    const off = document.createElement("canvas");
    off.width = 900;
    off.height = 1200;
    const ctx = off.getContext("2d");
    if (!ctx) return;
    draw(ctx, review, 900, 1200);
    off.toBlob((b) => {
      if (!b) return;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(b);
      a.download = `이달의 팔레트 ${review.month}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      setNote("그림으로 저장했어요");
    }, "image/png");
  }

  return (
    <figure className="cover">
      <canvas ref={ref} className="cover-canvas" role="img" aria-label={`${review.month} 이달의 팔레트, 기록 ${review.days.length}일`} />
      <figcaption className="cover-actions">
        <button type="button" className="btn btn-soft" onClick={save}>
          이달의 팔레트 저장
        </button>
        <span className="cover-note" role="status">
          {note}
        </span>
      </figcaption>
    </figure>
  );
}
