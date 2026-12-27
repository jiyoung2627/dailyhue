import type { CoverSpec } from "./cover";
import { mix } from "./cover";

/**
 * 표지 그리기 (브라우저 canvas). 화면에 보이는 표지와 내려받는 그림이 같은 함수로 그려진다.
 * 우표 모양(3:4): 가장자리 톱니 구멍, 크림색 종이, 이중 테두리와 네 귀퉁이 꽃무늬,
 * 가운데 창에는 오늘의 색(감정 + 한 일)이 물감처럼 번져 섞이고, 그 위에 날짜·감정, 아래에는 한 일과 데이터 무늬.
 */
export type CoverText = { kicker: string; date: string; weekday: string; emotion: string; line: string; foot?: string };

const FONT = '"Pretendard Variable", Pretendard, system-ui, sans-serif';
const PAPER = "#fdf9f1";

function lum(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

// 네 귀퉁이 꽃무늬: 동그라미 안에 꽃잎 다섯 개
function rosette(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, ink: string) {
  ctx.fillStyle = ink;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PAPER;
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2 - Math.PI / 2;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * r * 0.45, y + Math.sin(a) * r * 0.45, r * 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = ink;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.18, 0, Math.PI * 2);
  ctx.fill();
}

export function drawCover(ctx: CanvasRenderingContext2D, spec: CoverSpec, text: CoverText, w: number, h: number, phase = 0, showPattern = true) {
  ctx.save();
  ctx.clearRect(0, 0, w, h);

  const top = spec.stops[0].color;
  const frame = mix(top, "#4a4466", 0.5); // 테두리·글자색: 오늘 감정 색을 차분하게 눌러 쓴 잉크
  const frameSoft = mix(top, "#4a4466", 0.25);

  // 1) 종이 + 톱니 구멍 (가장자리를 반원으로 뚫는다)
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, w, h);
  const hole = w * 0.024;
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

  // 종이 결: 아주 옅은 점
  ctx.fillStyle = "rgba(120,100,80,0.05)";
  for (let i = 0; i < 160; i++) {
    const x = (((i * 97) % 100) / 100) * w;
    const y = (((i * 61 + 13) % 100) / 100) * h;
    ctx.fillRect(x, y, w * 0.003, w * 0.003);
  }

  // 2) 이중 테두리
  const f = w * 0.075;
  ctx.strokeStyle = frame;
  ctx.lineWidth = w * 0.012;
  ctx.strokeRect(f, f, w - f * 2, h - f * 2);
  ctx.lineWidth = w * 0.004;
  const f2 = f + w * 0.022;
  ctx.strokeRect(f2, f2, w - f2 * 2, h - f2 * 2);

  // 네 귀퉁이 꽃무늬
  // 네 귀퉁이 꽃무늬: 바깥 테두리와 안쪽 테두리 사이에 쏙 들어가게 (선과 겹치지 않음)
  const rr = w * 0.026;
  const ci = f2 + rr + w * 0.012;
  for (const [x, y] of [
    [ci, ci],
    [w - ci, ci],
    [ci, h - ci],
    [w - ci, h - ci],
  ])
    rosette(ctx, x, y, rr, frame);

  // 3) 머리띠: 가운데 이름
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = frame;
  ctx.font = `800 ${w * 0.05}px ${FONT}`;
  const title = "D A I L Y   H U E";
  ctx.fillText(title, w / 2, f2 + w * 0.06);
  const tw = ctx.measureText(title).width;
  for (const s of [-1, 1]) {
    const dx = w / 2 + s * (tw / 2 + w * 0.04);
    ctx.save();
    ctx.translate(dx, f2 + w * 0.06);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-w * 0.011, -w * 0.011, w * 0.022, w * 0.022);
    ctx.restore();
  }

  // 4) 가운데 창: 오늘의 색
  const wx = f2 + w * 0.035;
  const wy = f2 + w * 0.12;
  const ww = w - wx * 2;
  const wh = h - f2 - w * 0.29 - wy;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(wx, wy, ww, wh, w * 0.018);
  ctx.clip();

  // 물감처럼: 감정 색을 옅게 깐 종이 위에, 색마다 여러 방울이 번져 겹친다.
  // 방울 크기는 그 색의 몫만큼, 자리는 천천히 흘러 다녀서 색이 계속 서로 스며든다.
  ctx.fillStyle = mix(spec.stops[0].color, "#ffffff", 0.35);
  ctx.fillRect(wx, wy, ww, wh);
  const diag = Math.hypot(ww, wh);
  // 색을 번갈아 한 방울씩 얹어서, 나중 색이 앞 색을 덮어 버리지 않고 고루 섞이게 한다
  for (let k = 0; k < 4; k++) {
    spec.stops.forEach((s, si) => {
      if (si > 0 && k === 3) return;
      const seed = si * 7.3 + k * 2.1;
      // 감정 색은 위쪽에, 한 일의 색은 아래쪽부터 번져 올라온다
      const baseY = si === 0 ? 0.3 : 0.55 + ((si - 1) % 3) * 0.12;
      const rnd = (((Math.sin(seed * 12.9898) * 43758.5453) % 1) + 1) % 1; // 방울마다 정해진 자리 (매번 같다)
      const bx = wx + ww * (0.15 + 0.7 * rnd);
      const by = wy + wh * baseY;
      const x = bx + Math.sin(phase * 0.55 + seed) * ww * 0.16;
      const y = by + Math.cos(phase * 0.45 + seed * 1.7) * wh * 0.12;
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
  // 물감이 마르며 남는 가장자리 결: 아주 옅은 물자국 고리
  ctx.save();
  ctx.globalAlpha = 0.12;
  spec.stops.slice(1).forEach((s, si) => {
    const x = wx + ww * (0.3 + 0.4 * ((si * 0.37) % 1)) + Math.sin(phase * 0.4 + si) * ww * 0.08;
    const y = wy + wh * (0.62 + si * 0.08);
    const r = diag * (0.12 + 0.25 * Math.sqrt(s.share));
    ctx.strokeStyle = mix(s.color, "#3a3550", 0.3);
    ctx.lineWidth = w * 0.004;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.72, 0.3 + si, 0, Math.PI * 2);
    ctx.stroke();
  });
  ctx.restore();
  // 종이 결: 물감이 고이는 작은 알갱이
  ctx.fillStyle = "rgba(255,255,255,0.18)";
  for (let i = 0; i < 70; i++) {
    const x = wx + (((i * 73) % 100) / 100) * ww;
    const y = wy + (((i * 41 + 17) % 100) / 100) * wh;
    ctx.fillRect(x, y, w * 0.004, w * 0.004);
  }

  // 위쪽 은은한 빛 (첫 화면 물방울과 같은 결)
  const glow = ctx.createRadialGradient(wx + ww * 0.25, wy + wh * 0.15, 0, wx + ww * 0.25, wy + wh * 0.15, ww * 0.7);
  glow.addColorStop(0, "rgba(255,255,255,0.45)");
  glow.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(wx, wy, ww, wh);

  // 창 안 글자
  const ink = lum(top) > 0.32 ? "#3a3550" : "#ffffff";
  const sub = ink === "#ffffff" ? "rgba(255,255,255,0.85)" : "rgba(58,53,80,0.7)";
  const p = w * 0.05;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = sub;
  ctx.font = `700 ${w * 0.034}px ${FONT}`;
  ctx.fillText(text.kicker, wx + p, wy + p + w * 0.03);
  ctx.fillStyle = ink;
  ctx.font = `800 ${w * 0.19}px ${FONT}`;
  ctx.fillText(text.date, wx + p - w * 0.008, wy + p + w * 0.22);
  ctx.font = `500 ${w * 0.042}px ${FONT}`;
  ctx.fillText(text.weekday, wx + p, wy + p + w * 0.29);
  ctx.font = `750 ${w * 0.095}px ${FONT}`;
  ctx.fillText(text.emotion, wx + p, wy + wh - p);
  ctx.restore();

  // 창 테두리
  ctx.strokeStyle = frameSoft;
  ctx.lineWidth = w * 0.004;
  ctx.beginPath();
  ctx.roundRect(wx, wy, ww, wh, w * 0.018);
  ctx.stroke();

  // 5) 아래: 데이터 무늬 (한 활동마다 한 줄, AI 추천 비율만큼 굵기가 다른 막대) + 한 일 + 출처
  let y = wy + wh + w * 0.03;
  if (showPattern && spec.patterns.length) {
    const rowH = w * 0.016;
    spec.patterns.slice(0, 3).forEach((pt) => {
      const total = pt.bars.reduce((a, b) => a + b, 0) || 1;
      let x = wx;
      pt.bars.forEach((b, i) => {
        const bw = (b / total) * ww - w * 0.008;
        ctx.fillStyle = i % 2 ? mix(pt.color, PAPER, 0.5) : mix(pt.color, "#3a3550", 0.25);
        ctx.beginPath();
        ctx.roundRect(x, y, Math.max(2, bw), rowH, rowH / 2);
        ctx.fill();
        x += bw + w * 0.008;
      });
      y += rowH + w * 0.01;
    });
  }

  const bottom = h - f2;
  ctx.textAlign = "center";
  ctx.fillStyle = frame;
  ctx.font = `800 ${w * 0.04}px ${FONT}`;
  ctx.fillText(text.line, w / 2, bottom - w * 0.075);
  if (text.foot) {
    ctx.fillStyle = frameSoft;
    ctx.font = `500 ${w * 0.026}px ${FONT}`;
    ctx.fillText(text.foot, w / 2, bottom - w * 0.03);
  }
  ctx.restore();
}
