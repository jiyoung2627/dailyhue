"use client";

import { useEffect, useRef } from "react";

/**
 * 첫 화면 동그라미: 가장자리가 물결처럼 천천히 일렁이고, 안에서는 여러 색이 그라데이션으로 천천히 섞인다.
 * colors 를 바꾸면 그 색들로 섞인다. 움직임 줄이기 설정을 켠 기기에서는 멈춘 그림으로 그린다.
 */
export default function Orb({ colors, size = 280, label }: { colors: string[]; size?: number; label?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const colorsRef = useRef(colors);
  colorsRef.current = colors;

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let live = true;

    const draw = (ms: number) => {
      const t = ms / 1000;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.round(c.clientWidth * dpr);
      if (c.width !== w || c.height !== w) {
        c.width = w;
        c.height = w;
      }
      const cx = w / 2;
      const R = w * 0.4;
      ctx.clearRect(0, 0, w, w);

      // 1) 물결 가장자리: 반지름이 각도와 시간에 따라 조금씩 달라진다
      ctx.save();
      ctx.beginPath();
      const N = 120;
      for (let i = 0; i <= N; i++) {
        const a = (i / N) * Math.PI * 2;
        const r =
          R *
          (1 +
            0.016 * Math.sin(3 * a + t * 0.8) +
            0.011 * Math.sin(5 * a - t * 1.1) +
            0.007 * Math.sin(9 * a + t * 0.6));
        const x = cx + Math.cos(a) * r;
        const y = cx + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();

      // 바깥에 은은한 빛
      ctx.shadowColor = colorsRef.current[0] + "99";
      ctx.shadowBlur = w * 0.08;
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.clip();

      // 2) 안쪽: 색 덩어리들이 천천히 떠다니며 섞인다
      const cols = colorsRef.current;
      ctx.fillStyle = cols[0];
      ctx.fillRect(0, 0, w, w);
      ctx.globalCompositeOperation = "source-over";
      cols.forEach((col, i) => {
        const p = i * 1.7;
        const x = cx + Math.cos(t * 0.23 + p) * R * 0.55 + Math.sin(t * 0.11 + p * 2) * R * 0.2;
        const y = cx + Math.sin(t * 0.19 + p * 1.3) * R * 0.55 + Math.cos(t * 0.13 + p) * R * 0.2;
        const g = ctx.createRadialGradient(x, y, 0, x, y, R * 1.05);
        g.addColorStop(0, col + "ee");
        g.addColorStop(0.55, col + "66");
        g.addColorStop(1, col + "00");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, w);
      });

      // 3) 표면 물결: 아주 옅은 흰 줄이 천천히 흐른다
      ctx.globalAlpha = 0.1;
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = w * 0.004;
      for (let k = 0; k < 4; k++) {
        ctx.beginPath();
        const base = cx - R * 0.45 + k * R * 0.32;
        for (let x = cx - R; x <= cx + R; x += w / 60) {
          const y = base + Math.sin(x / (R * 0.35) + t * 0.6 + k) * R * 0.04;
          if (x === cx - R) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // 4) 물방울 입체감: 아래쪽 안쪽은 살짝 어둡게, 가장자리는 밝게 빛나게
      const shade = ctx.createRadialGradient(cx - R * 0.25, cx - R * 0.3, R * 0.2, cx, cx, R * 1.05);
      shade.addColorStop(0, "rgba(255,255,255,0)");
      shade.addColorStop(0.75, "rgba(70,50,120,0.06)");
      shade.addColorStop(1, "rgba(70,50,120,0.22)");
      ctx.fillStyle = shade;
      ctx.fillRect(0, 0, w, w);

      // 아래쪽 반사광 (물방울 밑면이 빛을 모으는 부분)
      const caustic = ctx.createRadialGradient(cx + R * 0.2, cx + R * 0.72, 0, cx + R * 0.2, cx + R * 0.72, R * 0.55);
      caustic.addColorStop(0, "rgba(255,255,255,0.45)");
      caustic.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = caustic;
      ctx.fillRect(0, 0, w, w);

      // 큰 하이라이트: 왼쪽 위에 매끈한 타원 빛 (천천히 살짝 움직임)
      ctx.save();
      const hx = cx - R * 0.38 + Math.sin(t * 0.5) * R * 0.02;
      const hy = cx - R * 0.48 + Math.cos(t * 0.4) * R * 0.02;
      ctx.translate(hx, hy);
      ctx.rotate(-0.6);
      ctx.scale(1, 0.55);
      const spec = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 0.42);
      spec.addColorStop(0, "rgba(255,255,255,0.95)");
      spec.addColorStop(0.45, "rgba(255,255,255,0.55)");
      spec.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = spec;
      ctx.beginPath();
      ctx.arc(0, 0, R * 0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 작은 반짝임 점
      const sp = 0.75 + 0.25 * Math.sin(t * 1.6);
      ctx.fillStyle = `rgba(255,255,255,${0.95 * sp})`;
      ctx.beginPath();
      ctx.arc(cx - R * 0.12, cx - R * 0.62, R * 0.045, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 5) 가장자리 빛: 물방울 테두리가 얇게 반짝인다
      ctx.save();
      ctx.beginPath();
      for (let i = 0; i <= N; i++) {
        const a = (i / N) * Math.PI * 2;
        const r = R * (1 + 0.016 * Math.sin(3 * a + t * 0.8) + 0.011 * Math.sin(5 * a - t * 1.1) + 0.007 * Math.sin(9 * a + t * 0.6));
        const x = cx + Math.cos(a) * r;
        const y = cx + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      const rim = ctx.createLinearGradient(cx - R, cx - R, cx + R, cx + R);
      rim.addColorStop(0, "rgba(255,255,255,0.95)");
      rim.addColorStop(0.5, "rgba(255,255,255,0.25)");
      rim.addColorStop(1, "rgba(255,255,255,0.8)");
      ctx.strokeStyle = rim;
      ctx.lineWidth = w * 0.007;
      ctx.stroke();
      ctx.restore();
    };

    const loop = (ms: number) => {
      if (!live) return;
      draw(ms);
      raf = requestAnimationFrame(loop);
    };
    if (reduce) draw(0);
    else raf = requestAnimationFrame(loop);
    return () => {
      live = false;
      cancelAnimationFrame(raf);
    };
  }, []);

  return <canvas ref={ref} className="orb" style={{ width: size }} role="img" aria-label={label ?? "여러 색이 천천히 섞이는 동그라미"} />;
}
