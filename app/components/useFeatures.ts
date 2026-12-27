"use client";

import { useEffect, useState } from "react";
import { DEFAULT_FEATURES, FEATURES_EVENT, readFeatures, type Features } from "@/lib/features";

export function useFeatures(): Features {
  const [f, setF] = useState<Features>(DEFAULT_FEATURES);
  useEffect(() => {
    const sync = () => setF(readFeatures());
    sync();
    window.addEventListener(FEATURES_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(FEATURES_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  return f;
}
