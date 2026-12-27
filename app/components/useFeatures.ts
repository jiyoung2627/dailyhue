"use client";

import { DEFAULT_FEATURES, type Features } from "@/lib/features";

/** 기능 켜고 끄기 칸을 없애서, 이제 모든 기능이 늘 켜져 있다 (예전에 꺼 둔 값은 쓰지 않는다) */
export function useFeatures(): Features {
  return DEFAULT_FEATURES;
}
