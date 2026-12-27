"use client";

import { useEffect, useRef } from "react";

/**
 * 첫 화면 물방울
 * - 투명한 물방울 안에서 여러 색이 천천히 섞인다. 테두리는 흰 후광처럼 은은하게 빛난다.
 * - 마우스를 올리거나 손가락을 대기만 해도 그 자리에 가장 가까운 색의 비중이 커지고, 
 * - 누른 채 바깥으로 끌면 표면장력처럼 살짝 당겨졌다가, 놓으면 빠르게 톡 돌아온다.
 * 움직임 줄이기 설정을 켠 기기에서는 멈춘 그림으로 그리고, 반응할 때만 잠깐 그린다.
 */

function soften(hex: string, t = 0.3) {
  const v = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return "#" + v.map((x) => Math.round(x + (255 - x) * t).toString(16).padStart(2, "0")).join("");
}
const hx = (v: number) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0");

export default function Orb({ colors, size = 280, label }: { colors: string[]; size?: number; label?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const colorsRef = useRef(colors.map((c) => soften(c)));
  colorsRef.current = colors.map((c) => soften(c));

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let live = true;

    const hover = { on: false, x: 0, y: 0 };
    const boosts = colorsRef.current.map(() => 0);
    const pull = { angle: 0, amp: 0, vel: 0, target: 0 };
    const blobPos: { x: number; y: number }[] = [];
    const geo = () => {
      const w = c.width;
      return { w, cx: w / 2, R: w * 0.37 };
    };

    // 물방울 가장자리: 거의 완전한 원 + 아주 잔잔한 떨림 (+ 당긴 쪽만 매끈하게 늘어남)
    const radiusAt = (a: number, t: number, R: number) => {
      let r = R * (1 + 0.006 * Math.sin(3 * a + t * 0.9) + 0.004 * Math.sin(5 * a - t * 1.3));
      if (Math.abs(pull.amp) > 0.01) {
        let d = Math.abs(a - pull.angle) % (Math.PI * 2);
        if (d > Math.PI) d = Math.PI * 2 - d;
        r += pull.amp * Math.exp(-(d * d) / 0.22);
      }
      return r;
    };
    const shape = (t: number, cx: number, R: number, keep = false) => {
      if (!keep) ctx.beginPath();
      const N = 160;
      for (let i = 0; i <= N; i++) {
        const a = (i / N) * Math.PI * 2;
        const r = radiusAt(a, t, R);
        const x = cx + Math.cos(a) * r;
        const y = cx + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
    };

    const draw = (ms: number) => {
      const t = reduce ? 0 : ms / 1000;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w0 = Math.round(c.clientWidth * dpr);
      if (c.width !== w0 || c.height !== w0) {
        c.width = w0;
        c.height = w0;
      }
      const { w, cx, R } = geo();
      const cols = colorsRef.current;

      // 마우스가 올라가 있는 동안: 가장 가까운 색이 커진다
      if (hover.on && blobPos.length) {
        let best = 0;
        let bd = Infinity;
        blobPos.forEach((p, i) => {
          const d = (p.x - hover.x) ** 2 + (p.y - hover.y) ** 2;
          if (d < bd) {
            bd = d;
            best = i;
          }
        });
        boosts[best] = Math.min(1, boosts[best] + 0.045);
      }
      for (let i = 0; i < boosts.length; i++) boosts[i] = Math.max(0, boosts[i] - 0.009);

      // 표면장력: 단단한 스프링이라 빠르게 돌아오고 출렁임이 짧다
      pull.vel += (pull.target - pull.amp) * 0.32;
      pull.vel *= 0.62;
      pull.amp += pull.vel;

      ctx.clearRect(0, 0, w, w);

      // 0) 아래쪽에 떨어지는 옅은 그림자
      const sy = cx + R * 1.08;
      const sh = ctx.createRadialGradient(cx, sy, 0, cx, sy, R * 0.8);
      sh.addColorStop(0, "rgba(150,160,210,0.16)");
      sh.addColorStop(1, "rgba(150,160,210,0)");
      ctx.save();
      ctx.translate(0, sy);
      ctx.scale(1, 0.16);
      ctx.translate(0, -sy);
      ctx.fillStyle = sh;
      ctx.fillRect(0, 0, w, w);
      ctx.restore();

      ctx.save();
      shape(t, cx, R);
      ctx.clip();

      // 1) 투명한 몸통: 아주 옅은 물빛 바탕
      ctx.fillStyle = "rgba(250,248,255,0.55)";
      ctx.fillRect(0, 0, w, w);

      // 2) 안에서 섞이는 색들 (투명하게, 마우스 올린 색은 넓고 진하게)
      const order = cols.map((_, i) => i).sort((a, b) => boosts[a] - boosts[b]);
      for (const i of order) {
        const p = i * 1.7;
        const x = cx + Math.cos(t * 0.23 + p) * R * 0.52 + Math.sin(t * 0.11 + p * 2) * R * 0.2;
        const y = cx + Math.sin(t * 0.19 + p * 1.3) * R * 0.52 + Math.cos(t * 0.13 + p) * R * 0.2;
        blobPos[i] = { x, y };
        const b = boosts[i];
        const g = ctx.createRadialGradient(x, y, 0, x, y, R * (0.85 + b * 0.5));
        g.addColorStop(0, cols[i] + hx(0xe6 + b * 25));
        g.addColorStop(0.5, cols[i] + hx(0x78 + b * 70));
        g.addColorStop(1, cols[i] + "00");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, w);
      }

      // 4) 굴절 테두리: 가장자리로 갈수록 빛이 꺾여 살짝 어둡고 푸른빛
      const edge = ctx.createRadialGradient(cx, cx, R * 0.7, cx, cx, R * 1.02);
      edge.addColorStop(0, "rgba(140,155,210,0)");
      edge.addColorStop(0.8, "rgba(255,255,255,0.08)");
      edge.addColorStop(1, "rgba(255,255,255,0.4)");
      ctx.fillStyle = edge;
      ctx.fillRect(0, 0, w, w);

      // 5) 아래쪽 안쪽에 빛이 모이는 초승달 (물방울이 렌즈처럼 빛을 모음)
      ctx.save();
      ctx.translate(cx + R * 0.12, cx + R * 0.6);
      ctx.scale(1.5, 0.6);
      const cau = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 0.42);
      cau.addColorStop(0, "rgba(255,255,255,0.75)");
      cau.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = cau;
      ctx.beginPath();
      ctx.arc(0, 0, R * 0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 6) 위쪽 반사: 선명한 타원 하이라이트 + 작은 반사
      ctx.save();
      ctx.translate(cx - R * 0.36, cx - R * 0.5);
      ctx.rotate(-0.55);
      ctx.scale(1, 0.48);
      const spec = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 0.36);
      spec.addColorStop(0, "rgba(255,255,255,1)");
      spec.addColorStop(0.55, "rgba(255,255,255,0.85)");
      spec.addColorStop(0.8, "rgba(255,255,255,0.25)");
      spec.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = spec;
      ctx.beginPath();
      ctx.arc(0, 0, R * 0.36, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = "rgba(255,255,255,0.95)";
      ctx.beginPath();
      ctx.ellipse(cx + R * 0.02, cx - R * 0.7, R * 0.07, R * 0.035, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 7) 성스러운 빛 테두리: 바깥으로 번지는 흰 후광 + 천천히 숨 쉬듯 밝아지는 빛 테두리 + 아주 옅은 무지갯빛
      const breathe = 0.8 + 0.2 * Math.sin(t * 1.1);
      const halo = ctx.createRadialGradient(cx, cx, R * 0.92, cx, cx, R * 1.32);
      halo.addColorStop(0, `rgba(255,255,255,${0.95 * breathe})`);
      halo.addColorStop(0.18, `rgba(240,232,255,${0.6 * breathe})`);
      halo.addColorStop(0.5, `rgba(228,220,255,${0.25 * breathe})`);
      halo.addColorStop(1, "rgba(228,220,255,0)");
      ctx.save();
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.rect(0, 0, w, w);
      shape(t, cx, R, true);
      ctx.fill("evenodd");
      ctx.restore();

      ctx.save();
      shape(t, cx, R);
      ctx.shadowColor = `rgba(214,200,255,${breathe})`;
      ctx.shadowBlur = w * 0.05;
      ctx.strokeStyle = "rgba(255,255,255,0.95)";
      ctx.lineWidth = w * 0.006;
      ctx.stroke();
      ctx.shadowBlur = w * 0.02;
      ctx.stroke();
      ctx.restore();

      // 무지갯빛 결: 테두리를 따라 아주 옅게 천천히 돈다
      const cg = (ctx as CanvasRenderingContext2D & { createConicGradient?: (a: number, x: number, y: number) => CanvasGradient }).createConicGradient;
      if (cg) {
        const g = cg.call(ctx, t * 0.15, cx, cx);
        ["#ffd6e6", "#e6dcff", "#d4f0ff", "#ddf7e8", "#fff0d6", "#ffd6e6"].forEach((col, i, arr) => g.addColorStop(i / (arr.length - 1), col + "aa"));
        shape(t, cx, R * 0.975);
        ctx.strokeStyle = g;
        ctx.lineWidth = w * 0.008;
        ctx.stroke();
      }
    };

    const toCanvas = (e: PointerEvent) => {
      const r = c.getBoundingClientRect();
      const k = c.width / r.width;
      return { x: (e.clientX - r.left) * k, y: (e.clientY - r.top) * k };
    };
    let pressed = false;
    const onMove = (e: PointerEvent) => {
      const p = toCanvas(e);
      const { cx, R } = geo();
      const dx = p.x - cx;
      const dy = p.y - cx;
      const d = Math.hypot(dx, dy);
      hover.x = p.x;
      hover.y = p.y;
      hover.on = d < R;
      if (pressed) {
        pull.angle = Math.atan2(dy, dx);
        pull.target = Math.max(0, Math.min(R * 0.14, (d - R * 0.65) * 0.35));
      }
      wake();
    };
    const onDown = (e: PointerEvent) => {
      pressed = true;
      c.setPointerCapture(e.pointerId);
      onMove(e);
    };
    const onUp = () => {
      pressed = false;
      pull.target = 0;
      wake();
    };
    const onLeave = () => {
      if (!pressed) hover.on = false;
    };
    const onTouchEnd = () => {
      hover.on = false;
    };
    c.addEventListener("pointerdown", onDown);
    c.addEventListener("pointermove", onMove);
    c.addEventListener("pointerup", onUp);
    c.addEventListener("pointercancel", onUp);
    c.addEventListener("pointerleave", onLeave);
    c.addEventListener("touchend", onTouchEnd);

    const loop = (ms: number) => {
      if (!live) return;
      draw(ms);
      raf = requestAnimationFrame(loop);
    };
    let sleepTimer = 0;
    const wake = () => {
      if (!reduce) return;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(loop);
      clearTimeout(sleepTimer);
      sleepTimer = window.setTimeout(() => cancelAnimationFrame(raf), 4000);
    };
    if (reduce) draw(0);
    else raf = requestAnimationFrame(loop);

    return () => {
      live = false;
      cancelAnimationFrame(raf);
      clearTimeout(sleepTimer);
      c.removeEventListener("pointerdown", onDown);
      c.removeEventListener("pointermove", onMove);
      c.removeEventListener("pointerup", onUp);
      c.removeEventListener("pointercancel", onUp);
      c.removeEventListener("pointerleave", onLeave);
      c.removeEventListener("touchend", onTouchEnd);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      className="orb"
      style={{ width: size }}
      role="img"
      aria-label={label ?? "여러 색이 섞인 투명한 물방울. 마우스를 올리면 그 색이 퍼져요"}
    />
  );
}
