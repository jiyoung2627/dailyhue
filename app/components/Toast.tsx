"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

/** 아래에서 톡 올라오는 짧은 알림. 몇 초 뒤 저절로 사라진다. 어떤 칸 안에서 띄워도 화면 맨 위에 보이도록 body에 붙인다 */
export default function Toast({ children, onClose, ms = 4500 }: { children: React.ReactNode; onClose: () => void; ms?: number }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  useEffect(() => {
    const id = window.setTimeout(onClose, ms);
    return () => clearTimeout(id);
  }, [onClose, ms]);
  if (!mounted) return null;
  return createPortal(
    <div className="toast" role="status">
      <span className="toast-drop" aria-hidden />
      <span className="toast-text toast-text-keep">{children}</span>
      <button type="button" className="toast-x" aria-label="알림 닫기" onClick={onClose}>
        ×
      </button>
    </div>,
    document.body,
  );
}
