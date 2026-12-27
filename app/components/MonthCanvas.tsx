"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Toast from "./Toast";
import type { MonthReview } from "@/lib/month";
import { EMOTION } from "@/lib/emotions";

const SERIF = '"Pretendard Variable", Pretendard, system-ui, sans-serif';
const SANS = '"Pretendard Variable", Pretendard, system-ui, sans-serif'; // 본문 글꼴

/** 이달의 팔레트: 화가의 팔레트처럼, 날마다 그날의 색 물감이 칸마다 찍혀 한 장이 된다 */
function mixHex(a: string, b: string, t: number) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return "#" + pa.map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, "0")).join("");
}
function dab(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string, seed: number) {
  const N = 9;
  const pts = Array.from({ length: N }, (_, k) => {
    const a = (k / N) * Math.PI * 2;
    const rr = r * (0.9 + 0.12 * Math.sin(k * 2.3 + seed * 1.7) + 0.06 * Math.cos(k * 3.1 + seed));
    return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.94];
  });
  ctx.beginPath();
  for (let k = 0; k <= N; k++) {
    const [x1, y1] = pts[k % N];
    const [x2, y2] = pts[(k + 1) % N];
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;
    if (k === 0) ctx.moveTo(mx, my);
    else ctx.quadraticCurveTo(x1, y1, mx, my);
  }
  ctx.closePath();
  const g = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.35, r * 0.1, cx, cy, r * 1.15);
  g.addColorStop(0, mixHex(color, "#ffffff", 0.4));
  g.addColorStop(0.6, color);
  g.addColorStop(1, mixHex(color, "#5d4f8a", 0.22));
  ctx.fillStyle = g;
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.beginPath();
  ctx.ellipse(cx - r * 0.35, cy - r * 0.35, r * 0.28, r * 0.15, -0.6, 0, Math.PI * 2);
  ctx.fill();
}

function draw(ctx: CanvasRenderingContext2D, r: MonthReview, w: number, h: number) {
  ctx.clearRect(0, 0, w, h);
  // 팔레트 판: 크림색, 모서리가 둥근 판
  const rad = w * 0.06;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(0, 0, w, h, rad);
  ctx.clip();
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, "#fffdf8");
  bg.addColorStop(1, "#f9f4ff");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const pad = w * 0.08;
  const [y, m] = r.month.split("-").map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const first = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
  const cols = 7;
  const gap = w * 0.02;
  const cell = (w - pad * 2 - gap * (cols - 1)) / cols;
  const top = h * 0.27;
  const byDay = new Map(r.days.map((d) => [Number(d.day.slice(8)), d]));
  for (let d = 1; d <= last; d++) {
    const i = first + d - 1;
    const x = pad + (i % cols) * (cell + gap);
    const yy = top + Math.floor(i / cols) * (cell + gap);
    // 물감 칸 (오목한 우물)
    ctx.beginPath();
    ctx.roundRect(x, yy, cell, cell, cell * 0.28);
    const well = ctx.createLinearGradient(x, yy, x, yy + cell);
    well.addColorStop(0, "rgba(232,226,244,0.9)");
    well.addColorStop(1, "rgba(255,255,255,0.95)");
    ctx.fillStyle = well;
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.95)";
    ctx.lineWidth = w * 0.003;
    ctx.stroke();
    const rec = byDay.get(d);
    if (rec) dab(ctx, x + cell / 2, yy + cell / 2, cell * 0.36, rec.color, d);
  }

  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "rgba(58,53,80,0.55)";
  ctx.font = `600 ${w * 0.034}px ${SANS}`;
  ctx.fillText("이달의 팔레트", pad, pad + w * 0.02);
  ctx.fillStyle = "#3a3550";
  ctx.font = `800 ${w * 0.12}px ${SERIF}`;
  ctx.fillText(`${y}.${String(m).padStart(2, "0")}`, pad - w * 0.006, pad + w * 0.16);
  // 판 아래: 이름
  ctx.font = `700 ${w * 0.045}px Comfortaa, ${SANS}`;
  const nm = "Daily Hue";
  const nw = ctx.measureText(nm).width;
  const ng = ctx.createLinearGradient(pad, 0, pad + nw, 0);
  ng.addColorStop(0, "#eea3bf");
  ng.addColorStop(0.45, "#b3a0ea");
  ng.addColorStop(0.8, "#8cc3dc");
  ng.addColorStop(1, "#9ad6b4");
  ctx.fillStyle = ng;
  ctx.fillText(nm, pad, h - pad * 0.8);
  ctx.restore();
}

export default function MonthCanvas({ review }: { review: MonthReview }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [note, setNote] = useState("");
  const closeNote = useCallback(() => setNote(""), []);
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
      setNote("이달의 팔레트를 그림으로 저장했어요!");
    }, "image/png");
  }

  return (
    <figure className="cover">
      <canvas ref={ref} className="month-canvas" role="img" aria-label={`${review.month} 이달의 팔레트, 기록 ${review.days.length}일`} />
      <figcaption className="cover-actions">
        <button type="button" className="btn btn-soft" onClick={save}>
          이달의 팔레트 저장
        </button>
      </figcaption>
      {note && <Toast onClose={closeNote}>{note}</Toast>}
    </figure>
  );
}
