/**
 * 로고: 투명한 파스텔 물감 방울 몇 개가 둥글게 겹치고, 둘레에 작은 방울이 튄 자리에 흰 흘림 글씨.
 * 방울마다 위쪽에 아주 옅은 빛을 넣어 비눗방울처럼 맑게 보이게 했다.
 */
export default function Logo({ className }: { className?: string }) {
  const blobs = [
    { cx: 82, cy: 60, r: 44, c: "#f7a8c2" },
    { cx: 136, cy: 54, r: 46, c: "#c3b2f2" },
    { cx: 176, cy: 70, r: 34, c: "#ffd29a" },
    { cx: 116, cy: 84, r: 32, c: "#a9d8ec" },
  ];
  return (
    <svg className={className} viewBox="0 0 248 128" aria-hidden>
      <defs>
        <radialGradient id="logo-shine" cx="35%" cy="28%" r="70%">
          <stop offset="0" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="0.45" stopColor="#fff" stopOpacity="0.08" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <filter id="logo-text" x="-10%" y="-30%" width="120%" height="170%">
          <feDropShadow dx="0" dy="2.5" stdDeviation="2.6" floodColor="#6b5a9e" floodOpacity="0.42" />
        </filter>
      </defs>
      {blobs.map((b, i) => (
        <g key={i}>
          <circle cx={b.cx} cy={b.cy} r={b.r} fill={b.c} opacity="0.62" />
          <circle cx={b.cx} cy={b.cy} r={b.r} fill="url(#logo-shine)" />
          <circle cx={b.cx} cy={b.cy} r={b.r - 0.8} fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="1.2" />
        </g>
      ))}
      {/* 튄 방울 */}
      <circle cx="34" cy="98" r="6.5" fill="#f7a8c2" opacity="0.7" />
      <circle cx="22" cy="84" r="3.6" fill="#c3b2f2" opacity="0.75" />
      <circle cx="220" cy="34" r="6" fill="#ffd29a" opacity="0.75" />
      <circle cx="232" cy="50" r="3.2" fill="#a9d8ec" opacity="0.8" />
      <circle cx="104" cy="10" r="3.4" fill="#c3b2f2" opacity="0.7" />
      <text x="126" y="80" textAnchor="middle" className="logo-word" fill="#fff" filter="url(#logo-text)">
        Daily Hue
      </text>
    </svg>
  );
}
