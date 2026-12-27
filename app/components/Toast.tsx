"use client";

import { useEffect } from "react";

/** 아래에서 톡 올라오는 짧은 알림. 몇 초 뒤 저절로 사라진다 */
export default function Toast({ children, onClose, ms = 4500 }: { children: React.ReactNode; onClose: () => void; ms?: number }) {
  useEffect(() => {
    const id = window.setTimeout(onClose, ms);
    return () => clearTimeout(id);
  }, [onClose, ms]);
  return (
    <div className="toast" role="status">
      <span className="toast-drop" aria-hidden />
      <span className="toast-text toast-text-keep">{children}</span>
      <button type="button" className="toast-x" aria-label="알림 닫기" onClick={onClose}>
        ×
      </button>
    </div>
  );
}
