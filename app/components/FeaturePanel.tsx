"use client";

import { FEATURES, writeFeatures } from "@/lib/features";
import { useFeatures } from "./useFeatures";

/** 기능 켜고 끄기: 써 보면서 넣을 기능을 고르는 용도 */
export default function FeaturePanel() {
  const f = useFeatures();
  return (
    <details className="features">
      <summary>기능 켜고 끄기</summary>
      <p className="features-sub">써 보면서 마음에 드는 기능만 남겨 보세요. 이 기기에만 저장돼요.</p>
      <ul>
        {FEATURES.map((x) => (
          <li key={x.id}>
            <label className="feat">
              <input type="checkbox" checked={f[x.id]} onChange={(e) => writeFeatures({ ...f, [x.id]: e.target.checked })} />
              <span>
                <b>{x.label}</b>
                <small>{x.desc}</small>
              </span>
            </label>
          </li>
        ))}
      </ul>
    </details>
  );
}
