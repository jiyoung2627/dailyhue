"use client";

import { useEffect, useRef } from "react";
import { coverSpec } from "@/lib/cover";
import type { DayRecord } from "@/lib/diary";
import { drawCover } from "@/lib/draw";

/** 우표첩·달력 칸에 들어가는 작은 우표: 그날 만든 우표와 같은 물감 색을, 글자 없이 */
export default function MiniStamp({ rec }: { rec: DayRecord }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const key = `${rec.emotion}|${rec.picks.join()}|${rec.done.join()}`;
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const paint = () => {
      const r = c.getBoundingClientRect();
      if (!r.width) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      c.width = Math.round(r.width * dpr);
      c.height = Math.round(r.height * dpr);
      const ctx = c.getContext("2d");
      if (!ctx) return;
      const spec = coverSpec(rec.emotion, rec.picks.length ? rec.picks : ["_"], rec.done, { patterns: rec.patterns, agreement: rec.agreement });
      drawCover(ctx, spec, { kicker: "", date: "", weekday: "", emotion: "", line: "" }, c.width, c.height, 0, false, true);
    };
    paint();
    const ro = new ResizeObserver(paint);
    ro.observe(c);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return <canvas ref={ref} className="mini-stamp" aria-hidden />;
}
