"use client";

import type { Badge, BadgeId } from "@/lib/badges";
import { EMOTIONS } from "@/lib/emotions";

/** 특별 우표 그림: 일반 우표(물감 창)와 다르게, 조건마다 다른 그림과 금빛 '특별' 소인 */
export function Art({ id, color }: { id: BadgeId; color?: string }) {
  if (id === "theme")
    return (
      <svg viewBox="0 0 100 100" aria-hidden>
        <circle cx="50" cy="46" r="26" fill={color ?? "#ddd6f5"} opacity="0.85" />
        <circle cx="41" cy="37" r="8" fill="#fff" opacity="0.55" />
        <path d="M28 82 Q50 70 72 82" fill="none" stroke={color ?? "#ddd6f5"} strokeWidth="4" strokeLinecap="round" opacity="0.7" />
      </svg>
    );
  if (id === "week")
    return (
      <svg viewBox="0 0 100 100" aria-hidden>
        {Array.from({ length: 7 }, (_, i) => {
          const a = Math.PI * (0.92 - (i / 6) * 0.84);
          const x = 50 + Math.cos(a) * 32;
          const y = 62 - Math.sin(a) * 32;
          const c = ["#F6B8C8", "#FFD77A", "#BFE0B8", "#A8D6E8", "#C9B8F0", "#F7C6A3", "#B5E3D8"][i];
          return <path key={i} d={`M${x} ${y - 7} C ${x + 6} ${y - 1}, ${x + 5} ${y + 6}, ${x} ${y + 6} C ${x - 5} ${y + 6}, ${x - 6} ${y - 1}, ${x} ${y - 7}Z`} fill={c} opacity="0.9" />;
        })}
        <text x="50" y="70" textAnchor="middle" className="sp-num">7</text>
      </svg>
    );
  if (id === "rainbow")
    return (
      <svg viewBox="0 0 100 100" aria-hidden>
        {EMOTIONS.map((e, i) => (
          <path key={e.id} d={`M ${14 + i * 3} 74 A ${36 - i * 3} ${36 - i * 3} 0 0 1 ${86 - i * 3} 74`} fill="none" stroke={e.color} strokeWidth="3.2" strokeLinecap="round" opacity="0.85" />
        ))}
        <circle cx="50" cy="74" r="6" fill="#fff" stroke="#e7e1ef" />
      </svg>
    );
  return (
    <svg viewBox="0 0 100 100" aria-hidden>
      {Array.from({ length: 20 }, (_, i) => {
        const c = EMOTIONS[(i * 3) % EMOTIONS.length].color;
        return <circle key={i} cx={22 + (i % 5) * 14} cy={26 + Math.floor(i / 5) * 14} r="5.6" fill={c} opacity="0.85" />;
      })}
      <text x="50" y="92" textAnchor="middle" className="sp-cap">
        20
      </text>
    </svg>
  );
}

const SERIAL: Record<BadgeId, string> = { week: "No.01", rainbow: "No.02", month: "No.03", theme: "No.T" };

/**
 * 받은 특별 우표의 얼굴: 톱니 종이 + 금박 이중 테두리 + 그림 + 둥근 SPECIAL 소인 + 일련번호.
 * 날마다 받는 일반 우표(물감 창)와 한눈에 달라 보이게 한다.
 */
export function SpecialFace({ badge, size = "md" }: { badge: Pick<Badge, "id" | "title" | "color">; size?: "sm" | "md" | "lg" }) {
  return (
    <span className={`spf spf-${size}`} style={badge.color ? { ["--th" as string]: badge.color } : undefined}>
      <span className="spf-paper">
        <span className="spf-frame">
          <Art id={badge.id} color={badge.color} />
          <span className="spf-name">{badge.title.replace(" 우표", "")}</span>
          <span className="spf-serial">{SERIAL[badge.id]}</span>
        </span>
      </span>
      <svg className="spf-seal" viewBox="0 0 100 100" aria-hidden>
        <defs>
          <path id={`seal-${badge.id}-${size}`} d="M50 50 m-36 0 a36 36 0 1 1 72 0 a36 36 0 1 1 -72 0" />
        </defs>
        <circle cx="50" cy="50" r="46" fill="none" strokeWidth="3" />
        <circle cx="50" cy="50" r="27" fill="none" strokeWidth="1.6" />
        <text className="spf-ring">
          <textPath href={`#seal-${badge.id}-${size}`}>SPECIAL · DAILY HUE · SPECIAL ·</textPath>
        </text>
        <text x="50" y="57" textAnchor="middle" className="spf-star">
          특별
        </text>
      </svg>
    </span>
  );
}

export default function SpecialStamps({ badges, title = "특별 우표" }: { badges: Badge[]; title?: string }) {
  const got = badges.filter((b) => b.earned).length;
  return (
    <section className="special" aria-label={title}>
      <div className="special-head">
        <p className="special-title">
          {title} <span>{got}/{badges.length}</span>
        </p>
        <p className="special-sub">매일 받는 우표와 달리, 조건을 채우면 한 번 받는 기념우표예요. 받은 우표는 엽서에 붙여 친구에게 보낼 수 있어요.</p>
      </div>
      <ol className="special-list">
        {badges.map((b) => (
          <li key={b.id} className={b.earned ? "sp is-earned" : "sp"}>
            {b.earned ? (
              <SpecialFace badge={b} />
            ) : (
              <span className="sp-empty" aria-hidden>
                <span>?</span>
              </span>
            )}
            <b>{b.title}</b>
            {b.earned ? (
              <small>
                {b.at ? `${Number(b.at.slice(5, 7))}월 ${Number(b.at.slice(8))}일에 받았어요` : "받았어요"}
                {b.demo && " (예시 기록)"}
              </small>
            ) : (
              <small>
                {b.rule} · <em>{b.have}/{b.goal}</em>
              </small>
            )}
            {!b.earned && (
              <span className="sp-bar" aria-hidden>
                <i style={{ width: `${(b.have / b.goal) * 100}%` }} />
              </span>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
