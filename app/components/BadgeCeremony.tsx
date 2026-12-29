"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import type { Badge } from "@/lib/badges";
import { SpecialFace } from "./SpecialStamps";

/**
 * 특별 우표를 받는 순간: 화면 가운데로 기념우표가 내려앉고 소인이 찍히고, 물감 방울이 흩날린다.
 * 여러 장을 한꺼번에 받으면 한 장씩 넘겨 본다. Esc나 바깥을 누르면 닫힌다.
 */
const DROPS = ["#F6B8C8", "#FFD77A", "#BFE0B8", "#A8D6E8", "#C9B8F0", "#F7C6A3", "#B5E3D8", "#F8C8D5"];

export default function BadgeCeremony({ badges, onClose, onSend }: { badges: Badge[]; onClose: () => void; onSend?: () => void }) {
  const [i, setI] = useState(0);
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  if (!mounted || !badges.length) return null;
  const b = badges[i];
  const last = i === badges.length - 1;
  return createPortal(
    <div className="cer" role="dialog" aria-modal="true" aria-labelledby="cer-title" onClick={onClose}>
      <div className="cer-card" onClick={(e) => e.stopPropagation()} key={b.id}>
        <span className="cer-drops" aria-hidden>
          {DROPS.map((c, n) => (
            <i key={n} style={{ ["--c" as string]: c, ["--x" as string]: `${(n - 3.5) * 38}px`, ["--d" as string]: `${n * 60}ms` }} />
          ))}
        </span>
        <p className="cer-kicker">특별 우표를 받았어요{badges.length > 1 ? ` · ${i + 1}/${badges.length}` : ""}</p>
        <div className="cer-stamp">
          <SpecialFace badge={b} size="lg" />
        </div>
        <h2 id="cer-title" className="cer-title">{b.title}</h2>
        <p className="cer-rule">{b.rule.replace("받아요", "받는 기념우표예요")}</p>
        <p className="cer-use">우표첩에 붙여 두었어요. 친구에게 엽서를 보낼 때 함께 붙일 수 있어요.</p>
        <div className="cer-actions">
          {last ? (
            <>
              {onSend && (
                <button type="button" className="btn btn-main" onClick={onSend}>
                  엽서에 붙여 보내기
                </button>
              )}
              <button type="button" className="btn btn-ghost" onClick={onClose}>
                우표첩에 붙여 두기
              </button>
            </>
          ) : (
            <button type="button" className="btn btn-main" onClick={() => setI(i + 1)}>
              다음 특별 우표 보기
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
