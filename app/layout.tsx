import type { Metadata, Viewport } from "next";
import Link from "next/link";
import TopNav from "./components/TopNav";
import FeaturePanel from "./components/FeaturePanel";
import "@fontsource/comfortaa/latin-700.css";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://dailyhue.vercel.app"),
  title: { default: "Daily Hue — 오늘의 마음에 맞는 처방, 하루의 색이 모여 팔레트로", template: "%s — Daily Hue" },
  description:
    "오늘의 감정을 고르면 화면이 그 색으로 물들고, AI들이 실제로 추천한 곳으로 처방 세 가지를 드려요. 해 본 만큼 색이 섞여 오늘의 표지가 되고, 한 달이 쌓이면 다음 달 처방을 받아요. 데이터 출처: GenRank.com",
  openGraph: { type: "website", locale: "ko_KR", siteName: "Daily Hue" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#FBF7FF", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <head>
        <link rel="preconnect" href="https://cdn.jsdelivr.net" crossOrigin="" />
        <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/pretendard@1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css" />
      </head>
      <body>
        <a className="skip" href="#main">
          본문으로 건너뛰기
        </a>
        <header className="top">
          <Link href="/" className="brand" aria-label="Daily Hue 처음으로">
            <svg className="brand-name" viewBox="0 0 172 36" aria-hidden>
              <defs>
                <linearGradient id="brand-grad" x1="0" x2="1" y1="0" y2="0">
                  <stop offset="0" stopColor="#f3b3c9" />
                  <stop offset="0.45" stopColor="#c2b2f0" />
                  <stop offset="0.8" stopColor="#9fcfe4" />
                  <stop offset="1" stopColor="#b0e0c4" />
                </linearGradient>
              </defs>
              {/* 글꼴의 가장 굵은 굵기보다 조금 더 굵게: 같은 그라데이션으로 얇은 획을 한 번 더 두른다 */}
              <text x="1" y="27" fill="url(#brand-grad)" stroke="url(#brand-grad)" strokeWidth="2.4" strokeLinejoin="round">
                Daily Hue
              </text>
            </svg>
          </Link>
          <TopNav />
        </header>
        <main id="main">{children}</main>
        <footer className="foot">
          <nav className="foot-links" aria-label="더 보기">
            <Link href="/method">만든 방법</Link>
          </nav>
          <FeaturePanel />
          <p>
            처방 속 AI 추천 데이터 출처:{" "}
            <a href="https://www.genrank.com/ko-kr" target="_blank" rel="noopener noreferrer">
              GenRank.com
            </a>{" "}
            (GenRank.com API). AI가 많이 언급한 곳일 뿐, 품질이나 효과를 보증하는 순위가 아니에요.
          </p>
          <p>
            Daily Hue는 의료 서비스가 아니에요. 많이 힘들 땐 자살예방 상담전화 <a href="tel:109">109</a>, 정신건강 위기상담전화{" "}
            <a href="tel:15770199">1577-0199</a>에서 24시간 이야기를 들어 줘요.
          </p>
          <p>감정 기록은 이 기기의 브라우저에만 저장되고, 어디로도 보내지 않아요.</p>
        </footer>
      </body>
    </html>
  );
}
