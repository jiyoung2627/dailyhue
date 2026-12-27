"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "오늘" },
  { href: "/calendar", label: "이번 달" },
  { href: "/method", label: "만든 방법" },
];

/** 상단 메뉴: 반투명 알약 안에 세 메뉴를 모으고, 지금 있는 곳은 흰 칸으로 표시한다. */
export default function TopNav() {
  const path = usePathname() || "/";
  const active = (href: string) => (href === "/" ? path === "/" || path.startsWith("/a/") : path.startsWith(href));
  return (
    <nav className="nav" aria-label="메뉴">
      {LINKS.map((l) => (
        <Link key={l.href} href={l.href} aria-current={active(l.href) ? "page" : undefined}>
          {l.label}
        </Link>
      ))}
    </nav>
  );
}
