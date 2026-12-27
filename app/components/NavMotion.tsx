"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * 페이지를 옮길 때의 움직임: 안쪽 링크를 누르면 지금 화면이 살짝 가라앉으며 흐려지고(0.2초),
 * 새 화면은 template.tsx 에서 떠오르며 나타난다. 움직임 줄이기를 켠 기기에서는 바로 옮긴다.
 */
export default function NavMotion() {
  const router = useRouter();
  const path = usePathname();

  useEffect(() => {
    document.documentElement.classList.remove("is-leaving");
  }, [path]);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const onClick = (e: MouseEvent) => {
      if (reduce || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as HTMLElement | null)?.closest?.("a");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin) return;
      if (url.pathname === location.pathname && url.search === location.search) return; // 같은 페이지 (#이동 등)
      e.preventDefault();
      e.stopPropagation();
      document.documentElement.classList.add("is-leaving");
      window.setTimeout(() => {
        router.push(url.pathname + url.search + url.hash);
        window.scrollTo({ top: 0 });
      }, 200);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [router]);

  return null;
}
