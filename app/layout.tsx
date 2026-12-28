import type { Metadata, Viewport } from "next";
import Link from "next/link";
import Logo from "./components/Logo";
import NavMotion from "./components/NavMotion";
import TopNav from "./components/TopNav";
import "@fontsource/comfortaa/latin-700.css";
import "@fontsource/pacifico/latin-400.css";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://dailyhue.vercel.app"),
  title: { default: "Daily Hue — AI 6곳에 물어본 오늘의 기분 처방, 우표로 모아 엽서로", template: "%s — Daily Hue" },
  description:
    "뭘 해야 기분이 나아질지 고민될 때, 감정 하나만 고르면 AI 6곳이 실제로 추천한 곳으로 오늘 해 볼 일 세 가지를 정해 드려요. 해 본 만큼 물드는 우표로 모으고, 친구에게 엽서로 보내요. 데이터 출처: GenRank.com",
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
            <Logo className="brand-logo" />
          </Link>
          <TopNav />
        </header>
        <NavMotion />
        <main id="main">{children}</main>
        <footer className="foot">
          <nav className="foot-links" aria-label="더 보기">
            <Link href="/method" className="btn btn-ghost foot-btn">
              만든 방법
            </Link>
          </nav>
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
