import type { CoverSpec } from "./cover";
import { mix } from "./cover";

/**
 * 표지 그리기 (브라우저 canvas). 화면에 보이는 표지와 내려받는 그림이 같은 함수로 그려진다.
 * 우표(3:4): 톱니 구멍이 난 흰 종이 위에 둥근 창 하나. 창 안에서는 오늘의 색(감정 + 한 일)이
 * 물감처럼 번져 섞이고, 그 위에 날짜·감정과 작은 물방울. 아래에는 이름(Daily Hue)과 오늘의 한 줄.
 * 물감이 흘러 다니는 폭은 AI 의견이 엇갈린 정도(spec.wave)를 따른다.
 */
export type CoverText = { kicker: string; date: string; weekday: string; emotion: string; line: string; foot?: string };

const FONT = '"Pretendard Variable", Pretendard, system-ui, sans-serif';
const ROUND = 'Comfortaa, "Pretendard Variable", Pretendard, system-ui, sans-serif';
const PAPER = "#fffdf8";
const INK = "#3a3550";

function lum(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

// 감정 우표와 같은 물방울: 아래는 둥글고 위는 뾰족, 빛 한 점
function droplet(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.arc(0, 0, r, -Math.PI / 4, (Math.PI * 5) / 4);
  ctx.lineTo(0, -r * Math.SQRT2);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, -r * 1.4, 0, r);
  g.addColorStop(0, "rgba(255,255,255,0.95)");
  g.addColorStop(1, "rgba(255,255,255,0.45)");
  ctx.fillStyle = g;
  ctx.shadowColor = "rgba(90,70,140,0.18)";
  ctx.shadowBlur = r * 0.8;
  ctx.shadowOffsetY = r * 0.25;
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.fillStyle = "rgba(255,255,255,1)";
  ctx.beginPath();
  ctx.ellipse(-r * 0.32, r * 0.05, r * 0.2, r * 0.13, -0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** mini: 우표첩·달력의 작은 칸용. 글자 없이 톱니 종이와 물감 창만 그린다 */
export function drawCover(ctx: CanvasRenderingContext2D, spec: CoverSpec, text: CoverText, w: number, h: number, phase = 0, _showPattern = true, mini = false) {
  void _showPattern;
  ctx.save();
  ctx.clearRect(0, 0, w, h);

  // 1) 종이 + 톱니 구멍
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, w, h);
  const hole = w * 0.022;
  ctx.globalCompositeOperation = "destination-out";
  const nx = Math.round(w / (hole * 3));
  const ny = Math.round(h / (hole * 3));
  for (let i = 0; i < nx; i++) {
    const x = ((i + 0.5) * w) / nx;
    for (const y of [0, h]) {
      ctx.beginPath();
      ctx.arc(x, y, hole, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  for (let i = 0; i < ny; i++) {
    const y = ((i + 0.5) * h) / ny;
    for (const x of [0, w]) {
      ctx.beginPath();
      ctx.arc(x, y, hole, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalCompositeOperation = "source-over";

  // 2) 창: 둥근 모서리, 물감이 번지는 자리
  const m = w * 0.075;
  const wx = m;
  const wy = m;
  const ww = w - m * 2;
  const wh = mini ? h - m * 2 : h - m - w * 0.215;
  const rad = w * 0.04;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(wx, wy, ww, wh, rad);
  ctx.clip();

  // 물감 바탕: 감정 색을 위는 맑게, 아래는 조금 깊게
  const e0 = spec.stops[0].color;
  const bg = ctx.createLinearGradient(wx, wy, wx + ww * 0.3, wy + wh);
  bg.addColorStop(0, mix(e0, "#ffffff", 0.55));
  bg.addColorStop(0.6, mix(e0, "#ffffff", 0.3));
  bg.addColorStop(1, mix(e0, "#ffffff", 0.15));
  ctx.fillStyle = bg;
  ctx.fillRect(wx, wy, ww, wh);

  const diag = Math.hypot(ww, wh);
  const drift = 0.7 + spec.wave * 0.8; // AI 의견이 엇갈릴수록 물감이 크게 흘러 다닌다
  const rnd = (seed: number) => (((Math.sin(seed * 12.9898) * 43758.5453) % 1) + 1) % 1; // 매번 같은 '무작위'
  // 붓자국처럼 길쭉한 물감 덩어리를 색마다 여러 겹: 맑은 색 → 본색 → 깊은 색 순으로, 색을 번갈아 얹는다
  const layers = 6;
  for (let k = 0; k < layers; k++) {
    spec.stops.forEach((st, si) => {
      if (si > 0 && k >= 5) return;
      const seed = si * 7.3 + k * 2.1 + 1;
      const tone = k % 3 === 0 ? mix(st.color, "#ffffff", 0.3) : k % 3 === 1 ? st.color : mix(st.color, "#5d4f8a", 0.16);
      const baseY = si === 0 ? 0.28 + rnd(seed + 3) * 0.2 : 0.5 + ((si - 1) % 3) * 0.13 + rnd(seed + 5) * 0.1;
      const x = wx + ww * (0.1 + 0.8 * rnd(seed)) + Math.sin(phase * 0.5 + seed) * ww * 0.12 * drift;
      const y = wy + wh * baseY + Math.cos(phase * 0.4 + seed * 1.7) * wh * 0.08 * drift;
      const size = (0.16 + 0.42 * Math.sqrt(Math.max(0, st.share))) * (k % 3 === 2 ? 0.6 : 1) * (0.9 + 0.1 * Math.sin(phase * 0.7 + seed));
      const r = diag * size;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rnd(seed + 9) * Math.PI + Math.sin(phase * 0.2 + seed) * 0.15);
      ctx.scale(1.55, 0.72);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
      const a = k % 3 === 2 ? 0.55 : 0.7;
      const hx2 = (v: number) => Math.round(v * 255).toString(16).padStart(2, "0");
      g.addColorStop(0, tone + hx2(a));
      g.addColorStop(0.4, tone + hx2(a * 0.65));
      g.addColorStop(0.72, tone + hx2(a * 0.22));
      g.addColorStop(1, tone + "00");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }
  // 물감이 마르며 가장자리에 고이는 결: 창 둘레가 아주 살짝 진하다
  const pool = ctx.createRadialGradient(wx + ww / 2, wy + wh / 2, Math.min(ww, wh) * 0.42, wx + ww / 2, wy + wh / 2, diag * 0.62);
  pool.addColorStop(0, "rgba(0,0,0,0)");
  pool.addColorStop(1, mix(e0, "#5d4f8a", 0.25) + "38");
  ctx.fillStyle = pool;
  ctx.fillRect(wx, wy, ww, wh);
  // 은은한 빛 번짐 (물에 비친 빛)
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  const sheen = ctx.createLinearGradient(wx, wy + wh * 0.15, wx + ww, wy + wh * 0.55);
  sheen.addColorStop(0, "rgba(255,255,255,0)");
  sheen.addColorStop(0.45, "rgba(255,255,255,0.22)");
  sheen.addColorStop(0.6, "rgba(255,255,255,0)");
  ctx.fillStyle = sheen;
  ctx.fillRect(wx, wy, ww, wh);
  ctx.restore();
  // 위쪽 은은한 빛 (첫 화면 물방울과 같은 결)
  const glow = ctx.createRadialGradient(wx + ww * 0.25, wy + wh * 0.12, 0, wx + ww * 0.25, wy + wh * 0.12, ww * 0.75);
  glow.addColorStop(0, "rgba(255,255,255,0.5)");
  glow.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(wx, wy, ww, wh);
  // 종이 결
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  for (let i = 0; i < 70; i++) {
    const x = wx + (((i * 73) % 100) / 100) * ww;
    const y = wy + (((i * 41 + 17) % 100) / 100) * wh;
    ctx.fillRect(x, y, w * 0.004, w * 0.004);
  }

  if (mini) {
    ctx.restore();
    ctx.restore();
    return;
  }
  // 창 안 글자
  const top = spec.stops[0].color;
  const ink = lum(mix(top, "#ffffff", 0.2)) > 0.3 ? INK : "#ffffff";
  const sub = ink === "#ffffff" ? "rgba(255,255,255,0.85)" : "rgba(58,53,80,0.62)";
  const p = w * 0.06;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = sub;
  ctx.font = `600 ${w * 0.034}px ${FONT}`;
  ctx.fillText(text.kicker, wx + p, wy + p + w * 0.025);
  ctx.fillStyle = ink;
  ctx.font = `800 ${w * 0.185}px ${FONT}`;
  ctx.fillText(text.date, wx + p - w * 0.008, wy + p + w * 0.21);
  ctx.font = `500 ${w * 0.042}px ${FONT}`;
  ctx.fillStyle = sub;
  ctx.fillText(text.weekday, wx + p, wy + p + w * 0.275);
  // 팔레트: 창 아래쪽에 물감 칸. 첫 칸은 오늘의 감정 색, 다음 칸들은 했어요를 누른 처방의 색 (아직 안 한 칸은 비어 있음)
  const done = spec.stops.slice(1);
  const slots = Math.max(3, done.length);
  const pans = [spec.stops[0], ...done, ...Array(slots - done.length).fill(null)] as ({ color: string } | null)[];
  const pw = w * 0.115;
  const gap = w * 0.022;
  const px0 = wx + p;
  const py0 = wy + wh - p - pw;
  // 팔레트 받침: 반투명한 흰 판
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(px0 - w * 0.018, py0 - w * 0.018, pans.length * pw + (pans.length - 1) * gap + w * 0.036, pw + w * 0.036, w * 0.04);
  ctx.fillStyle = "rgba(255,255,255,0.42)";
  ctx.shadowColor = "rgba(90,70,140,0.16)";
  ctx.shadowBlur = w * 0.03;
  ctx.shadowOffsetY = w * 0.008;
  ctx.fill();
  ctx.restore();
  pans.forEach((pan, i) => {
    const x = px0 + i * (pw + gap);
    const y = py0;
    // 물감 칸 (살짝 오목하게)
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, pw, pw, w * 0.026);
    const well = ctx.createLinearGradient(x, y, x, y + pw);
    well.addColorStop(0, "rgba(235,230,245,0.9)");
    well.addColorStop(1, "rgba(255,255,255,0.95)");
    ctx.fillStyle = well;
    ctx.fill();
    ctx.clip();
    if (pan) {
      // 물감: 칸에 고인 듯 가장자리는 진하고 가운데는 맑게, 위쪽에 젖은 빛
      const cx = x + pw / 2;
      const cy = y + pw / 2;
      const g = ctx.createRadialGradient(cx - pw * 0.12, cy - pw * 0.14, pw * 0.05, cx, cy, pw * 0.62);
      g.addColorStop(0, mix(pan.color, "#ffffff", 0.35));
      g.addColorStop(0.6, pan.color);
      g.addColorStop(1, mix(pan.color, "#5d4f8a", 0.22));
      ctx.fillStyle = g;
      // 붓으로 찍은 듯 조금씩 울퉁불퉁한 물감 자국
      ctx.beginPath();
      const N = 9;
      const pts = Array.from({ length: N }, (_, k) => {
        const a = (k / N) * Math.PI * 2;
        const rr = pw * (0.36 + 0.06 * Math.sin(k * 2.3 + i * 1.7) + 0.03 * Math.cos(k * 3.1 + i));
        return [cx + Math.cos(a) * rr, cy + pw * 0.02 + Math.sin(a) * rr * 0.94];
      });
      for (let k = 0; k <= N; k++) {
        const [x1, y1] = pts[k % N];
        const [x2, y2] = pts[(k + 1) % N];
        const mx = (x1 + x2) / 2;
        const my = (y1 + y2) / 2;
        if (k === 0) ctx.moveTo(mx, my);
        else ctx.quadraticCurveTo(x1, y1, mx, my);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.75)";
      ctx.beginPath();
      ctx.ellipse(cx - pw * 0.14, cy - pw * 0.14, pw * 0.11, pw * 0.06, -0.6, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // 아직 비어 있는 칸
      ctx.strokeStyle = "rgba(150,140,190,0.35)";
      ctx.setLineDash([w * 0.008, w * 0.007]);
      ctx.lineWidth = w * 0.003;
      ctx.beginPath();
      ctx.roundRect(x + pw * 0.16, y + pw * 0.16, pw * 0.68, pw * 0.68, w * 0.016);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
    // 칸 테두리: 맑은 흰 선
    ctx.beginPath();
    ctx.roundRect(x, y, pw, pw, w * 0.026);
    ctx.strokeStyle = "rgba(255,255,255,0.9)";
    ctx.lineWidth = w * 0.004;
    ctx.stroke();
  });
  droplet(ctx, wx + ww - p - w * 0.02, wy + p + w * 0.045, w * 0.04);
  ctx.restore();

  // 창 둘레: 선 대신 안쪽으로 맑은 흰 빛
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(wx, wy, ww, wh, rad);
  ctx.strokeStyle = "rgba(255,255,255,0.7)";
  ctx.lineWidth = w * 0.006;
  ctx.stroke();
  // 색이 아주 옅은 날에도 창이 종이와 구분되게, 바깥쪽에 아주 옅은 보랏빛 선
  ctx.beginPath();
  ctx.roundRect(wx - w * 0.004, wy - w * 0.004, ww + w * 0.008, wh + w * 0.008, rad + w * 0.004);
  ctx.strokeStyle = "rgba(150,130,200,0.16)";
  ctx.lineWidth = w * 0.003;
  ctx.stroke();
  ctx.restore();

  // 3) 아래: 이름(둥근 글꼴, 파스텔 그라데이션) + 오늘의 한 줄 + 출처
  const by = wy + wh + w * 0.085;
  ctx.font = `700 ${w * 0.05}px ${ROUND}`;
  const name = "Daily Hue";
  const nw = ctx.measureText(name).width;
  const ng = ctx.createLinearGradient(wx, 0, wx + nw, 0);
  ng.addColorStop(0, "#eea3bf");
  ng.addColorStop(0.45, "#b3a0ea");
  ng.addColorStop(0.8, "#8cc3dc");
  ng.addColorStop(1, "#9ad6b4");
  ctx.fillStyle = ng;
  ctx.textAlign = "left";
  ctx.fillText(name, wx + w * 0.005, by);
  ctx.strokeStyle = ng;
  ctx.lineWidth = w * 0.002;
  ctx.strokeText(name, wx + w * 0.005, by);

  ctx.textAlign = "right";
  ctx.fillStyle = "#6f6a86";
  ctx.font = `600 ${w * 0.033}px ${FONT}`;
  ctx.fillText(text.line, wx + ww, by - w * 0.004);
  if (text.foot) {
    ctx.textAlign = "left";
    ctx.fillStyle = "#a29db6";
    ctx.font = `500 ${w * 0.024}px ${FONT}`;
    ctx.fillText(text.foot, wx + w * 0.005, by + w * 0.055);
  }
  ctx.restore();
}
