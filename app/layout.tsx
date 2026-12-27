import type { Metadata, Viewport } from "next";
import Link from "next/link";
import FeaturePanel from "./components/FeaturePanel";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://todays-cover.vercel.app"),
  title: { default: "오늘의 표지 — 감정에 맞는 처방과 나만의 하루 표지", template: "%s — 오늘의 표지" },
  description:
    "오늘의 감정을 고르면 화면이 그 색으로 물들고, AI들이 실제로 추천한 곳으로 처방 세 가지를 드려요. 해 본 만큼 색이 섞여 오늘의 표지가 되고, 한 달이 쌓이면 다음 달 처방을 받아요. 데이터 출처: GenRank.com",
  openGraph: { type: "website", locale: "ko_KR", siteName: "오늘의 표지" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#F3F4F7", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Gowun+Batang:wght@400;700&display=swap" />
        <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/pretendard@1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css" />
      </head>
      <body>
        <a className="skip" href="#main">
          본문으로 건너뛰기
        </a>
        <header className="top">
          <Link href="/" className="brand" aria-label="오늘의 표지 처음으로">
            <span className="brand-mark" aria-hidden>
              <i />
              <i />
              <i />
            </span>
            오늘의 표지
          </Link>
          <nav className="nav" aria-label="메뉴">
            <Link href="/">오늘</Link>
            <Link href="/calendar">이번 달</Link>
            <Link href="/method">만든 방법</Link>
          </nav>
        </header>
        <main id="main">{children}</main>
        <footer className="foot">
          <FeaturePanel />
          <p>
            처방 속 AI 추천 데이터 출처:{" "}
            <a href="https://www.genrank.com/ko-kr" target="_blank" rel="noopener noreferrer">
              GenRank.com
            </a>{" "}
            (GenRank.com API). AI가 많이 언급한 곳일 뿐, 품질이나 효과를 보증하는 순위가 아니에요.
          </p>
          <p>
            오늘의 표지는 의료 서비스가 아니에요. 많이 힘들 땐 자살예방 상담전화 <a href="tel:109">109</a>, 정신건강 위기상담전화{" "}
            <a href="tel:15770199">1577-0199</a>에서 24시간 이야기를 들어 줘요.
          </p>
          <p>감정 기록은 이 기기의 브라우저에만 저장되고, 어디로도 보내지 않아요.</p>
        </footer>
      </body>
    </html>
  );
}
