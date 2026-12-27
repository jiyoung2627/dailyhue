import type { CoverSpec } from "./cover";
import { mix } from "./cover";

/**
 * 표지 그리기 (브라우저 canvas). 화면에 보이는 표지와 내려받는 그림이 같은 함수로 그려진다.
 * 책 표지처럼 3:4 비율: 위에 날짜·감정, 아래에 한 일과 데이터 무늬.
 */
export type CoverText = { kicker: string; date: string; weekday: string; emotion: string; line: string; foot?: string };

const SERIF = '"Pretendard Variable", Pretendard, system-ui, sans-serif'; // 제목 글꼴
const SANS = '"Pretendard Variable", Pretendard, system-ui, sans-serif'; // 본문 글꼴

function lum(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function drawCover(ctx: CanvasRenderingContext2D, spec: CoverSpec, text: CoverText, w: number, h: number, phase = 0, showPattern = true) {
  ctx.save();
  ctx.clearRect(0, 0, w, h);

  // 1) 바탕: 감정 색이 위, 한 일의 색이 아래로 몫만큼. 경계는 부드럽게 섞는다
  const g = ctx.createLinearGradient(0, 0, w * 0.25, h);
  let at = 0;
  spec.stops.forEach((s, i) => {
    const mid = at + s.share / 2;
    if (i === 0) g.addColorStop(0, s.color);
    g.addColorStop(Math.min(1, Math.max(0, mid)), s.color);
    at += s.share;
  });
  g.addColorStop(1, spec.stops[spec.stops.length - 1].color);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // 2) 물결: 한 일이 있으면 그 색이 물결처럼 올라온다 (세기는 AI 의견이 엇갈린 정도)
  const amp = (0.012 + 0.03 * spec.wave) * h;
  spec.stops.slice(1).forEach((s, i) => {
    const base = h * (1 - (spec.progress * 0.62) + i * 0.05);
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += w / 48) {
      const y = base + Math.sin(x / w * Math.PI * 2 * (1.2 + i * 0.4) + phase + i) * amp;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fillStyle = mix(s.color, "#ffffff", 0.18) + "c8";
    ctx.fill();
  });

  // 3) 결: 흰 점을 흩뿌려 종이 느낌
  ctx.fillStyle = "rgba(255,255,255,0.35)";
  for (let i = 0; i < 90; i++) {
    const x = ((i * 97) % 100) / 100 * w;
    const y = ((i * 61 + 13) % 100) / 100 * h;
    ctx.beginPath();
    ctx.arc(x, y, w * (0.002 + ((i * 7) % 5) * 0.0012), 0, Math.PI * 2);
    ctx.fill();
  }

  const top = spec.stops[0].color;
  const ink = lum(top) > 0.32 ? "#3a3550" : "#ffffff";
  const sub = ink === "#ffffff" ? "rgba(255,255,255,0.82)" : "rgba(58,53,80,0.68)";
  const pad = w * 0.085;

  // 4) 테두리 (책 표지)
  ctx.strokeStyle = "rgba(255,255,255,0.75)";
  ctx.lineWidth = Math.max(1.5, w * 0.006);
  ctx.setLineDash([w * 0.018, w * 0.014]);
  ctx.beginPath();
  ctx.roundRect(pad * 0.45, pad * 0.45, w - pad * 0.9, h - pad * 0.9, w * 0.05);
  ctx.stroke();
  ctx.setLineDash([]);

  // 5) 글자
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = sub;
  ctx.font = `700 ${w * 0.036}px ${SANS}`;
  ctx.fillText(text.kicker, pad, pad + w * 0.04);

  ctx.fillStyle = ink;
  ctx.font = `800 ${w * 0.2}px ${SERIF}`;
  ctx.fillText(text.date, pad - w * 0.008, pad + w * 0.27);
  ctx.font = `500 ${w * 0.045}px ${SERIF}`;
  ctx.fillText(text.weekday, pad, pad + w * 0.345);

  ctx.font = `750 ${w * 0.11}px ${SERIF}`;
  ctx.fillText(text.emotion, pad, h * 0.56);

  // 6) 데이터 무늬: 한 활동마다 한 줄, AI 추천 비율만큼 굵기가 다른 막대
  const bottom = h - pad * 1.05;
  if (showPattern && spec.patterns.length) {
    const rowH = w * 0.022;
    spec.patterns.slice(0, 3).forEach((p, row) => {
      const y = bottom - w * 0.11 - row * (rowH + w * 0.014);
      const total = p.bars.reduce((a, b) => a + b, 0) || 1;
      let x = pad;
      const span = w - pad * 2;
      p.bars.forEach((b, i) => {
        const bw = (b / total) * span - w * 0.008;
        ctx.fillStyle = i % 2 ? "rgba(255,255,255,0.85)" : mix(p.color, "#3a3550", 0.22);
        ctx.beginPath();
        ctx.roundRect(x, y, Math.max(2, bw), rowH, rowH / 2);
        ctx.fill();
        x += bw + w * 0.008;
      });
    });
  }

  ctx.fillStyle = ink;
  ctx.font = `800 ${w * 0.042}px ${SANS}`;
  ctx.fillText(text.line, pad, bottom - w * 0.035);
  if (text.foot) {
    ctx.fillStyle = sub;
    ctx.font = `400 ${w * 0.028}px ${SANS}`;
    ctx.fillText(text.foot, pad, bottom + w * 0.012);
  }
  ctx.restore();
}
