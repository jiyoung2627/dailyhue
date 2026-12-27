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

  ctx.fillStyle = mix(spec.stops[0].color, "#ffffff", 0.35);
  ctx.fillRect(wx, wy, ww, wh);
  const diag = Math.hypot(ww, wh);
  const drift = 0.7 + spec.wave * 0.8; // AI 의견이 엇갈릴수록 물감이 크게 흘러 다닌다
  // 색을 번갈아 한 방울씩 얹어서, 나중 색이 앞 색을 덮어 버리지 않고 고루 섞이게 한다
  for (let k = 0; k < 4; k++) {
    spec.stops.forEach((s, si) => {
      if (si > 0 && k === 3) return;
      const seed = si * 7.3 + k * 2.1;
      const rnd = (((Math.sin(seed * 12.9898) * 43758.5453) % 1) + 1) % 1; // 방울마다 정해진 자리 (매번 같다)
      const baseY = si === 0 ? 0.3 : 0.55 + ((si - 1) % 3) * 0.12; // 감정 색은 위, 한 일의 색은 아래에서 번져 오른다
      const x = wx + ww * (0.15 + 0.7 * rnd) + Math.sin(phase * 0.55 + seed) * ww * 0.14 * drift;
      const y = wy + wh * baseY + Math.cos(phase * 0.45 + seed * 1.7) * wh * 0.1 * drift;
      const r = diag * (0.18 + 0.5 * Math.sqrt(Math.max(0, s.share))) * (0.85 + 0.15 * Math.sin(phase * 0.7 + seed));
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      const c = mix(s.color, "#ffffff", 0.06);
      g.addColorStop(0, c + "bf");
      g.addColorStop(0.45, c + "80");
      g.addColorStop(0.75, c + "2e");
      g.addColorStop(1, c + "00");
      ctx.fillStyle = g;
      ctx.fillRect(wx, wy, ww, wh);
    });
  }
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
  ctx.fillStyle = ink;
  ctx.font = `750 ${w * 0.095}px ${FONT}`;
  ctx.fillText(text.emotion, wx + p, wy + wh - p);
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
