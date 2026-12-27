"use client";

import { useEffect, useRef } from "react";

/**
 * 첫 화면 물방울
 * - 가장자리가 물결처럼 천천히 일렁이고, 안에서는 여러 색이 그라데이션으로 천천히 섞인다.
 * - 만지면(누르고 있으면) 그 자리에 가장 가까운 색이 점점 크게 퍼진다. 손을 떼면 천천히 원래대로 돌아온다.
 * - 누른 채 바깥쪽으로 끌면 표면이 그쪽으로 살짝 당겨졌다가, 놓으면 말랑하게 출렁이며 돌아온다.
 * 움직임 줄이기 설정을 켠 기기에서는 멈춘 그림으로 그리고, 만질 때만 잠깐 움직인다.
 */

// 색을 흰색과 섞어 더 옅은 파스텔로
function soften(hex: string, t = 0.35) {
  const v = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return "#" + v.map((x) => Math.round(x + (255 - x) * t).toString(16).padStart(2, "0")).join("");
}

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
    let still = reduce;

    const touch = { on: false, x: 0, y: 0 };
    const boosts = colorsRef.current.map(() => 0);
    const pull = { angle: 0, amp: 0, vel: 0, target: 0 };
    const blobPos: { x: number; y: number }[] = [];

    const radiusAt = (a: number, t: number, R: number) => {
      let r = R * (1 + 0.016 * Math.sin(3 * a + t * 0.8) + 0.011 * Math.sin(5 * a - t * 1.1) + 0.007 * Math.sin(9 * a + t * 0.6));
      if (Math.abs(pull.amp) > 0.01) {
        let d = Math.abs(a - pull.angle) % (Math.PI * 2);
        if (d > Math.PI) d = Math.PI * 2 - d;
        r += pull.amp * Math.exp(-(d * d) / 0.3); // 당긴 쪽만 부드럽게 늘어난다
      }
      return r;
    };

    const shape = (t: number, cx: number, R: number) => {
      ctx.beginPath();
      const N = 140;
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
      const t = ms / 1000;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.round(c.clientWidth * dpr);
      if (c.width !== w || c.height !== w) {
        c.width = w;
        c.height = w;
      }
      const cx = w / 2;
      const R = w * 0.37;
      const cols = colorsRef.current;

      // 만지는 동안: 손가락에 가장 가까운 색이 점점 커진다 / 안 만지면 천천히 원래대로
      if (touch.on && blobPos.length) {
        let best = 0;
        let bd = Infinity;
        blobPos.forEach((p, i) => {
          const d = (p.x - touch.x) ** 2 + (p.y - touch.y) ** 2;
          if (d < bd) {
            bd = d;
            best = i;
          }
        });
        boosts[best] = Math.min(1, boosts[best] + 0.012);
      }
      for (let i = 0; i < boosts.length; i++) boosts[i] = Math.max(0, boosts[i] - 0.003);

      // 당김 스프링
      pull.vel += (pull.target - pull.amp) * 0.12;
      pull.vel *= 0.8;
      pull.amp += pull.vel;

      ctx.clearRect(0, 0, w, w);

      // 1) 물방울 모양과 바깥 빛
      ctx.save();
      shape(t, cx, R);
      ctx.shadowColor = cols[0] + "99";
      ctx.shadowBlur = w * 0.07;
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.clip();

      // 2) 안쪽: 색 덩어리들이 떠다니며 섞인다 (만진 색은 더 크고 진하게, 맨 위로)
      ctx.fillStyle = "#fcfaff";
      ctx.fillRect(0, 0, w, w);
      const order = cols.map((_, i) => i).sort((a, b) => boosts[a] - boosts[b]);
      for (const i of order) {
        const col = cols[i];
        const p = i * 1.7;
        const x = cx + Math.cos(t * 0.23 + p) * R * 0.55 + Math.sin(t * 0.11 + p * 2) * R * 0.2;
        const y = cx + Math.sin(t * 0.19 + p * 1.3) * R * 0.55 + Math.cos(t * 0.13 + p) * R * 0.2;
        blobPos[i] = { x, y };
        const b = boosts[i];
        const rad = R * (0.95 + b * 0.45);
        const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
        const hex = (v: number) => Math.round(Math.min(255, v)).toString(16).padStart(2, "0");
        g.addColorStop(0, col + hex(0xdd + b * 34));
        g.addColorStop(0.55, col + hex(0x55 + b * 60));
        g.addColorStop(1, col + "00");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, w);
      }

      // 3) 표면 물결: 아주 옅은 흰 줄
      ctx.globalAlpha = 0.1;
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = w * 0.004;
      for (let k = 0; k < 4; k++) {
        ctx.beginPath();
        const base = cx - R * 0.45 + k * R * 0.32;
        const x0 = cx - R * 1.3;
        for (let x = x0; x <= cx + R * 1.3; x += w / 60) {
          const y = base + Math.sin(x / (R * 0.35) + t * 0.6 + k) * R * 0.04;
          if (x === x0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // 4) 물방울 입체감
      const shade = ctx.createRadialGradient(cx - R * 0.25, cx - R * 0.3, R * 0.2, cx, cx, R * 1.15);
      shade.addColorStop(0, "rgba(255,255,255,0)");
      shade.addColorStop(0.75, "rgba(110,90,160,0.04)");
      shade.addColorStop(1, "rgba(110,90,160,0.13)");
      ctx.fillStyle = shade;
      ctx.fillRect(0, 0, w, w);

      const caustic = ctx.createRadialGradient(cx + R * 0.2, cx + R * 0.72, 0, cx + R * 0.2, cx + R * 0.72, R * 0.55);
      caustic.addColorStop(0, "rgba(255,255,255,0.5)");
      caustic.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = caustic;
      ctx.fillRect(0, 0, w, w);

      ctx.save();
      ctx.translate(cx - R * 0.38 + Math.sin(t * 0.5) * R * 0.02, cx - R * 0.48 + Math.cos(t * 0.4) * R * 0.02);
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

      const sp = 0.75 + 0.25 * Math.sin(t * 1.6);
      ctx.fillStyle = `rgba(255,255,255,${0.95 * sp})`;
      ctx.beginPath();
      ctx.arc(cx - R * 0.12, cx - R * 0.62, R * 0.045, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 5) 가장자리 빛
      shape(t, cx, R);
      const rim = ctx.createLinearGradient(cx - R, cx - R, cx + R, cx + R);
      rim.addColorStop(0, "rgba(255,255,255,0.95)");
      rim.addColorStop(0.5, "rgba(255,255,255,0.25)");
      rim.addColorStop(1, "rgba(255,255,255,0.8)");
      ctx.strokeStyle = rim;
      ctx.lineWidth = w * 0.007;
      ctx.stroke();
    };

    // 손가락·마우스
    const toCanvas = (e: PointerEvent) => {
      const r = c.getBoundingClientRect();
      const k = c.width / r.width;
      return { x: (e.clientX - r.left) * k, y: (e.clientY - r.top) * k };
    };
    const updatePull = () => {
      const w = c.width;
      const cx = w / 2;
      const R = w * 0.37;
      const dx = touch.x - cx;
      const dy = touch.y - cx;
      pull.angle = Math.atan2(dy, dx);
      // 가장자리 근처부터 바깥으로 끌수록 늘어나되, 반지름의 26%까지만
      pull.target = Math.max(0, Math.min(R * 0.26, (Math.hypot(dx, dy) - R * 0.6) * 0.5));
    };
    let pressed = false;
    let t0 = 0;
    const onDown = (e: PointerEvent) => {
      pressed = true;
      c.setPointerCapture(e.pointerId);
      Object.assign(touch, toCanvas(e), { on: true });
      updatePull();
      wake();
    };
    const onMove = (e: PointerEvent) => {
      if (!pressed) return;
      Object.assign(touch, toCanvas(e));
      updatePull();
    };
    const onUp = () => {
      pressed = false;
      touch.on = false;
      pull.target = 0;
      wake();
    };
    c.addEventListener("pointerdown", onDown);
    c.addEventListener("pointermove", onMove);
    c.addEventListener("pointerup", onUp);
    c.addEventListener("pointercancel", onUp);

    const loop = (ms: number) => {
      if (!live) return;
      draw(still ? t0 : ms);
      raf = requestAnimationFrame(loop);
    };
    // 움직임 줄이기: 평소엔 멈춰 있고, 만질 때만 몇 초 그린다 (물결은 멈춘 채 색과 당김만 반응)
    let sleepTimer = 0;
    const wake = () => {
      if (!reduce) return;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(loop);
      clearTimeout(sleepTimer);
      sleepTimer = window.setTimeout(() => {
        if (!pressed) cancelAnimationFrame(raf);
      }, 6000);
    };
    if (reduce) draw(0);
    else {
      still = false;
      raf = requestAnimationFrame(loop);
    }

    return () => {
      live = false;
      cancelAnimationFrame(raf);
      clearTimeout(sleepTimer);
      c.removeEventListener("pointerdown", onDown);
      c.removeEventListener("pointermove", onMove);
      c.removeEventListener("pointerup", onUp);
      c.removeEventListener("pointercancel", onUp);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      className="orb"
      style={{ width: size }}
      role="img"
      aria-label={label ?? "여러 색이 천천히 섞이는 물방울. 만지면 그 자리의 색이 퍼지고, 끌면 살짝 당겨져요"}
    />
  );
}
