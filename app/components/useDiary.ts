"use client";

import { useEffect, useState } from "react";
import { DIARY_EVENT, readDiary, type Diary } from "@/lib/diary";

/** 기록을 읽고, 다른 탭이나 저장 이벤트가 오면 다시 읽는다. ready 전에는 서버 화면과 같게 비워 둔다 */
export function useDiary(): { diary: Diary; ready: boolean } {
  const [state, setState] = useState<{ diary: Diary; ready: boolean }>({ diary: {}, ready: false });
  useEffect(() => {
    const sync = () => setState({ diary: readDiary(), ready: true });
    sync();
    window.addEventListener(DIARY_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(DIARY_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  return state;
}
