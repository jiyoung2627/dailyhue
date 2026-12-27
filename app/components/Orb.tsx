"use client";

import { useEffect, useRef } from "react";

/**
 * 첫 화면 물방울
 * - 투명한 물방울 안에서 여러 색이 천천히 섞인다. 테두리는 흰 후광처럼 은은하게 빛난다.
 * - 마우스를 올리거나 손가락을 대기만 해도 그 자리에 가장 가까운 색의 비중이 커지고, 
 * - 누른 채 바깥으로 끌면 표면이 당겨지다가, 끝까지 당기거나 손을 놓으면 그 자리에서 비눗방울이 피어올라 떠다니다 톡 터지고, 표면은 제자리로 돌아온다.
 * 움직임 줄이기 설정을 켠 기기에서는 멈춘 그림으로 그리고, 반응할 때만 잠깐 그린다.
 */

function soften(hex: string, t = 0.3) {
  const v = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return "#" + v.map((x) => Math.round(x + (255 - x) * t).toString(16).padStart(2, "0")).join("");
}
const hx = (v: number) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0");

export default function Orb({ colors, size = 280, label }: { colors: string[]; size?: number; label?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const hitRef = useRef<HTMLDivElement>(null);
  const rawRef = useRef(colors);
  rawRef.current = colors;
  const colorsRef = useRef(colors.map((c) => soften(c)));
  colorsRef.current = colors.map((c) => soften(c));

  useEffect(() => {
    const c = ref.current;
    const hit = hitRef.current;
    if (!c || !hit) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let live = true;

    const hover = { on: false, x: 0, y: 0 };
    const soft = { x: 0, y: 0 };
    const boosts = colorsRef.current.map(() => 0);
    const pull = { angle: 0, amp: 0, vel: 0, target: 0 };
    // 비눗방울: 위치·속도·크기·색·남은 시간
    const drops: { x: number; y: number; vx: number; vy: number; r: number; col: string; life: number; seed: number; born: number }[] = [];
    let burst = false; // 한 번 튀고 나면 손을 뗄 때까지 다시 당겨지지 않는다
    let last = 0;
    const blobPos: { x: number; y: number }[] = [];
    const geo = () => {
      const w = c.width;
      return { w, cx: w / 2, R: w * 0.2 }; // 둘레에 비눗방울이 떠다닐 넓은 자리를 남긴다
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
    // 모양: 감정 우표 속 물방울처럼 아래는 둥글고 위는 뾰족하다 (둥근 부분은 여전히 잔잔하게 일렁인다)
    const shape = (t: number, cx: number, R: number, keep = false) => {
      if (!keep) ctx.beginPath();
      const cy = cx + R * 0.2; // 뾰족한 끝까지 포함해 가운데에 오도록 둥근 부분을 조금 내린다
      const a0 = -Math.PI / 4; // 오른쪽 위 접점
      const a1 = (Math.PI * 5) / 4; // 왼쪽 위 접점 (아래를 돌아서)
      const N = 140;
      for (let i = 0; i <= N; i++) {
        const a = a0 + ((a1 - a0) * i) / N;
        const r = radiusAt(a, t, R);
        const x = cx + Math.cos(a) * r;
        const y = cy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      const tipY = cy - R * Math.SQRT2 * (1 + 0.006 * Math.sin(t * 0.9));
      const sx = cx + Math.cos(a0) * radiusAt(a0, t, R);
      const sy = cy + Math.sin(a0) * radiusAt(a0, t, R);
      ctx.arcTo(cx, tipY, sx, sy, R * 0.08);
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
      // 마우스가 올라가 있는 동안: 가까운 색일수록(거리에 따라 부드럽게) 비중이 서서히 커진다.
      // 하나만 골라 툭 바꾸지 않고, 목표값으로 천천히 다가가서 색이 물감처럼 스르르 번진다.
      const sig2 = (R * 0.55) ** 2;
      // 손끝 자리도 부드럽게 따라간다 (빠르게 움직여도 색이 튀지 않게)
      if (hover.on) {
        soft.x += (hover.x - soft.x) * 0.12;
        soft.y += (hover.y - soft.y) * 0.12;
      }
      for (let i = 0; i < boosts.length; i++) {
        let target = 0;
        if (hover.on && blobPos[i]) {
          const d2 = (blobPos[i].x - soft.x) ** 2 + (blobPos[i].y - soft.y) ** 2;
          target = Math.exp(-d2 / sig2);
        }
        boosts[i] += (target - boosts[i]) * (target > boosts[i] ? 0.025 : 0.012);
      }

      // 표면장력: 단단한 스프링이라 빠르게 돌아오고 출렁임이 짧다
      pull.vel += (pull.target - pull.amp) * 0.32;
      pull.vel *= 0.62;
      pull.amp += pull.vel;

      ctx.clearRect(0, 0, w, w);

      // 0) 아래쪽에 떨어지는 옅은 그림자
      const sy = cx + R * 1.3;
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
      for (let i = 0; i < cols.length; i++) {
        const p = i * 1.7;
        const b = boosts[i];
        let x = cx + Math.cos(t * 0.23 + p) * R * 0.52 + Math.sin(t * 0.11 + p * 2) * R * 0.2;
        let y = cx + Math.sin(t * 0.19 + p * 1.3) * R * 0.52 + Math.cos(t * 0.13 + p) * R * 0.2;
        blobPos[i] = { x, y }; // 비중 계산은 원래 자리 기준 (끌려가도 기준이 흔들리지 않게)
        // 비중이 커진 색은 손끝 쪽으로 살짝 끌려온다
        if (b > 0.01) {
          x += (soft.x - x) * b * 0.25;
          y += (soft.y - y) * b * 0.25;
        }
        const g = ctx.createRadialGradient(x, y, 0, x, y, R * (0.85 + b * 0.4));
        g.addColorStop(0, cols[i] + hx(0xe6 + b * 25));
        g.addColorStop(0.5, cols[i] + hx(0x78 + b * 55));
        g.addColorStop(1, cols[i] + "00");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, w);
      }

      // 4) 굴절 테두리: 가장자리로 갈수록 빛이 꺾여 살짝 어둡고 푸른빛
      const edge = ctx.createRadialGradient(cx, cx + R * 0.2, R * 0.7, cx, cx + R * 0.2, R * 1.02);
      edge.addColorStop(0, "rgba(140,155,210,0)");
      edge.addColorStop(0.8, "rgba(255,255,255,0.08)");
      edge.addColorStop(1, "rgba(255,255,255,0.3)");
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

      // 7) 비눗방울처럼: 선 없이, 둘레에 아주 옅은 빛과 무지갯빛 막만 남긴다
      const breathe = 0.85 + 0.15 * Math.sin(t * 1.1);
      // 바깥 빛은 물방울 모양을 그대로 따라 번진다 (뾰족한 끝까지)
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, w, w);
      shape(t, cx, R, true);
      ctx.clip("evenodd"); // 물방울 바깥에만
      shape(t, cx, R);
      ctx.shadowColor = `rgba(240,234,255,${0.95 * breathe})`;
      ctx.shadowBlur = w * 0.045;
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.shadowBlur = w * 0.012;
      ctx.shadowColor = `rgba(255,255,255,${0.8 * breathe})`;
      ctx.fill();
      ctx.restore();
      const cg = (ctx as CanvasRenderingContext2D & { createConicGradient?: (a: number, x: number, y: number) => CanvasGradient }).createConicGradient;
      if (cg) {
        const g = cg.call(ctx, t * 0.15, cx, cx);
        ["#ffd6e6", "#e6dcff", "#d4f0ff", "#ddf7e8", "#fff0d6", "#ffd6e6"].forEach((col, i, arr) => g.addColorStop(i / (arr.length - 1), col + "55"));
        shape(t, cx, R * 0.99);
        ctx.strokeStyle = g;
        ctx.lineWidth = w * 0.004;
        ctx.stroke();
      }
      drawDrops(ms);
    };

    // 비눗방울: 당긴 자리에서 투명한 방울들이 피어올라 둥실 떠다니다가 톡 터진다
    const splash = () => {
      const { cx, R, w } = geo();
      const colors0 = rawRef.current;
      const ex = cx + Math.cos(pull.angle) * (R + pull.amp * 0.6);
      const ey = cx + Math.sin(pull.angle) * (R + pull.amp * 0.6);
      let col = colors0[0];
      let bd = Infinity;
      blobPos.forEach((p, i) => {
        const d = (p.x - ex) ** 2 + (p.y - ey) ** 2;
        if (d < bd) {
          bd = d;
          col = colors0[i];
        }
      });
      const n = 3 + Math.floor(Math.random() * 3);
      for (let k = 0; k < n; k++) {
        const a = pull.angle + (Math.random() - 0.5) * 1.9;
        const sp = w * (0.0008 + Math.random() * 0.0012);
        drops.push({
          x: ex + (Math.random() - 0.5) * w * 0.02,
          y: ey + (Math.random() - 0.5) * w * 0.02,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          r: w * (k === 0 ? 0.026 : 0.01 + Math.random() * 0.014),
          col,
          life: 1 + Math.random() * 0.5, // 방울마다 터지는 때가 다르다
          seed: Math.random() * 10,
          born: 0,
        });
      }
      if (drops.length > 16) drops.splice(0, drops.length - 16);
      pull.target = 0;
      pull.vel = -pull.amp * 0.7;
      burst = true;
    };

    const drawDrops = (ms: number) => {
      const dt = last ? Math.min(3, (ms - last) / 16.7) : 1;
      last = ms;
      const { w } = geo();
      const t = ms / 1000;
      for (let k = drops.length - 1; k >= 0; k--) {
        const d = drops[k];
        d.born = Math.min(1, d.born + 0.05 * dt); // 작게 시작해 부풀어 오른다
        d.vy -= w * 0.000012 * dt; // 가볍게 위로 떠오른다
        d.vx *= 0.985;
        d.vy *= 0.99;
        d.x += (d.vx + Math.sin(t * 1.1 + d.seed) * w * 0.00035) * dt; // 좌우로 살랑
        d.y += d.vy * dt;
        d.life -= 0.0045 * dt;
        if (d.life <= -0.12) {
          drops.splice(k, 1);
          continue;
        }
        const wob = 1 + 0.035 * Math.sin(t * 2.4 + d.seed);
        if (d.life > 0) {
          const r = d.r * d.born;
          ctx.save();
          ctx.translate(d.x, d.y);
          ctx.scale(wob, 2 - wob);
          // 속은 거의 투명, 가장자리만 은은한 색
          const body = ctx.createRadialGradient(0, 0, r * 0.55, 0, 0, r);
          body.addColorStop(0, "rgba(255,255,255,0.04)");
          body.addColorStop(0.75, d.col + "22");
          body.addColorStop(1, "rgba(255,255,255,0.45)");
          ctx.fillStyle = body;
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, Math.PI * 2);
          ctx.fill();
          // 무지갯빛 얇은 막
          const cg = (ctx as CanvasRenderingContext2D & { createConicGradient?: (a: number, x: number, y: number) => CanvasGradient }).createConicGradient;
          if (cg) {
            const g = cg.call(ctx, t * 0.8 + d.seed, 0, 0);
            ["#ffc4dc", "#d6c8ff", "#bfe6ff", "#c9f2d8", "#fff0bf", "#ffc4dc"].forEach((c2, i, arr) => g.addColorStop(i / (arr.length - 1), c2));
            ctx.strokeStyle = g;
          } else ctx.strokeStyle = "rgba(200,190,240,0.9)";
          ctx.globalAlpha = 0.45;
          ctx.lineWidth = Math.max(0.7, r * 0.035);
          ctx.stroke();
          ctx.globalAlpha = 1;
          // 반짝이는 빛 두 점
          ctx.fillStyle = "rgba(255,255,255,0.95)";
          ctx.beginPath();
          ctx.ellipse(-r * 0.38, -r * 0.42, r * 0.2, r * 0.11, -0.7, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(r * 0.35, r * 0.4, r * 0.06, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else {
          // 톡: 터지는 순간 작은 물보라 점들이 둘레로 흩어진다
          const p = -d.life / 0.12;
          ctx.fillStyle = `rgba(255,255,255,${0.9 * (1 - p)})`;
          for (let j = 0; j < 8; j++) {
            const a = (j / 8) * Math.PI * 2 + d.seed;
            const rr = d.r * (1 + p * 0.6);
            ctx.beginPath();
            ctx.arc(d.x + Math.cos(a) * rr, d.y + Math.sin(a) * rr, Math.max(0.8, d.r * 0.07 * (1 - p)), 0, Math.PI * 2);
            ctx.fill();
          }
        }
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
      if (!hover.on && boosts.every((b) => b < 0.02)) {
        soft.x = p.x;
        soft.y = p.y;
      }
      hover.x = p.x;
      hover.y = p.y;
      hover.on = d < R;
      if (pressed && !burst) {
        pull.angle = Math.atan2(dy, dx);
        const want = Math.max(0, (d - R * 0.65) * 0.35);
        pull.target = Math.min(R * 0.14, want);
        if (want >= R * 0.14 && pull.amp > R * 0.1) splash();
      }
      wake();
    };
    const onDown = (e: PointerEvent) => {
      pressed = true;
      hit.setPointerCapture(e.pointerId);
      onMove(e);
    };
    const onUp = () => {
      // 당긴 채로 놓아도 그 자리에서 톡 튄다
      if (pressed && !burst && pull.amp > geo().R * 0.04) splash();
      pressed = false;
      burst = false;
      pull.target = 0;
      wake();
    };
    const onLeave = () => {
      if (!pressed) hover.on = false;
    };
    const onTouchEnd = () => {
      hover.on = false;
    };
    hit.addEventListener("pointerdown", onDown);
    hit.addEventListener("pointermove", onMove);
    hit.addEventListener("pointerup", onUp);
    hit.addEventListener("pointercancel", onUp);
    hit.addEventListener("pointerleave", onLeave);
    hit.addEventListener("touchend", onTouchEnd);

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
      sleepTimer = window.setTimeout(() => cancelAnimationFrame(raf), 7000);
    };
    if (reduce) draw(0);
    else raf = requestAnimationFrame(loop);

    return () => {
      live = false;
      cancelAnimationFrame(raf);
      clearTimeout(sleepTimer);
      hit.removeEventListener("pointerdown", onDown);
      hit.removeEventListener("pointermove", onMove);
      hit.removeEventListener("pointerup", onUp);
      hit.removeEventListener("pointercancel", onUp);
      hit.removeEventListener("pointerleave", onLeave);
      hit.removeEventListener("touchend", onTouchEnd);
    };
  }, []);

  // 캔버스는 비눗방울이 떠다닐 수 있게 넓고, 만지는 자리(hit)는 물방울 둘레만큼만: 나머지 자리에서는 화면이 평소처럼 스크롤된다
  return (
    <div className="orb-wrap" style={{ width: size, height: size, marginLeft: `calc(50% - ${size / 2}px)`, marginRight: `calc(50% - ${size / 2}px)` }}>
      <canvas ref={ref} className="orb" role="img" aria-label={label ?? "여러 색이 섞인 투명한 물방울. 마우스를 올리면 그 색이 퍼져요"} />
      <div ref={hitRef} className="orb-hit" aria-hidden />
    </div>
  );
}
