"use client";

import type { Motion } from "@/lib/emotions";

/**
 * 화면 뒤 움직임: 감정마다 움직이는 방식이 다르고(motion), 세기(wave)는 AI 의견이 엇갈린 정도로 정해진다.
 * 움직임 줄이기 설정을 켠 기기에서는 멈춰 있다 (globals.css).
 */
const SPOTS = Array.from({ length: 16 }, (_, i) => {
  const x = (i * 37 + 11) % 100;
  const y = (i * 53 + 7) % 100;
  const s = 28 + ((i * 29) % 70);
  return { x, y, s, d: (i % 5) * 0.7, k: i % 3 };
});

export default function Backdrop({ motion, color, wave }: { motion: Motion | null; color: string; wave: number }) {
  return (
    <div className={`backdrop m-${motion ?? "none"}`} aria-hidden style={{ ["--spot" as string]: color, ["--wave" as string]: String(0.4 + wave * 1.2) }}>
      {SPOTS.map((p, i) => (
        <span
          key={i}
          className={`spot k${p.k}`}
          style={{ left: `${p.x}%`, top: `${p.y}%`, width: p.s, height: motion === "rain" ? p.s * 2.2 : p.s, animationDelay: `${-p.d * 2}s` }}
        />
      ))}
    </div>
  );
}
