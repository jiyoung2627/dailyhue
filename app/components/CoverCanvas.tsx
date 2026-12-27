"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Toast from "./Toast";
import type { CoverSpec, CoverStop } from "@/lib/cover";
import { drawCover, type CoverText } from "@/lib/draw";

/** 표지: 화면에 그리고, 같은 그림을 저장·공유한다 */
export default function CoverCanvas({
  spec,
  text,
  animate = true,
  pattern = true,
  fileName = "오늘의 표지.png",
  actions = true,
}: {
  spec: CoverSpec;
  text: CoverText;
  animate?: boolean;
  pattern?: boolean;
  fileName?: string;
  actions?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  // 화면에 보이는 색의 몫: 목표(spec)로 천천히 다가가서, 새 색이 물감처럼 번져 들어온다
  const shown = useRef<Map<string, number>>(new Map());
  const [note, setNote] = useState("");
  const closeNote = useCallback(() => setNote(""), []);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    let raf = 0;
    let stopped = false;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const paint = (phase: number) => {
      const r = c.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.round(r.width * dpr);
      const h = Math.round(r.height * dpr);
      if (c.width !== w || c.height !== h) {
        c.width = w;
        c.height = h;
      }
      const ctx = c.getContext("2d");
      if (ctx) drawCover(ctx, tweened(), text, w, h, phase, pattern);
    };
    const tweened = (): CoverSpec => {
      if (reduce) return spec;
      const m = shown.current;
      let moving = false;
      const stops: CoverStop[] = spec.stops.map((st, i) => {
        const key = st.color + i;
        const cur = m.get(key) ?? (m.size === 0 ? st.share : 0);
        const next = cur + (st.share - cur) * 0.035;
        if (Math.abs(next - st.share) > 0.002) moving = true;
        m.set(key, next);
        return { ...st, share: next };
      });
      for (const k of [...m.keys()]) if (!spec.stops.some((st, i) => st.color + i === k)) m.delete(k);
      settling = moving;
      return { ...spec, stops };
    };
    let settling = false;
    const loop = (t: number) => {
      if (stopped) return;
      paint(t / 1400);
      raf = requestAnimationFrame(loop);
    };
    // 글꼴이 준비된 뒤에 그려야 표지 글자가 맞게 나온다
    document.fonts?.ready.then(() => {
      if (stopped) return;
      if (animate && !reduce) raf = requestAnimationFrame(loop);
      else {
        // 무늬 움직임을 꺼도 색이 번지는 동안만은 그린다
        const settle = () => {
          if (stopped) return;
          paint(0);
          if (settling) raf = requestAnimationFrame(settle);
        };
        settle();
      }
    });
    const ro = new ResizeObserver(() => paint(0));
    ro.observe(c);
    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [spec, text, animate, pattern]);

  async function render(): Promise<Blob | null> {
    const off = document.createElement("canvas");
    off.width = 900;
    off.height = 1200;
    const ctx = off.getContext("2d");
    if (!ctx) return null;
    drawCover(ctx, spec, text, 900, 1200, 0, pattern);
    return new Promise((res) => off.toBlob((b) => res(b), "image/png"));
  }

  async function save() {
    const b = await render();
    if (!b) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(b);
    a.download = fileName;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    setNote("우표를 그림으로 저장했어요! 사진첩이나 다운로드 폴더에서 볼 수 있어요");
  }

  async function share() {
    const b = await render();
    if (!b) return;
    const file = new File([b], fileName, { type: "image/png" });
    try {
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: text.kicker, text: `${text.date} ${text.emotion} · Daily Hue` });
        return;
      }
    } catch {
      return; // 공유 창을 닫은 경우
    }
    await save();
    setNote("이 기기에서는 바로 공유가 안 돼서 그림으로 저장했어요");
  }

  return (
    <figure className="cover">
      <canvas ref={ref} className="cover-canvas" role="img" aria-label={`${text.date} ${text.weekday}, ${text.emotion}. ${text.line}`} />
      {actions && (
        <figcaption className="cover-actions">
          <button type="button" className="btn btn-soft" onClick={save}>
            그림으로 저장
          </button>
          <button type="button" className="btn btn-soft" onClick={share}>
            공유하기
          </button>
        </figcaption>
      )}
      {note && <Toast onClose={closeNote}>{note}</Toast>}
    </figure>
  );
}
