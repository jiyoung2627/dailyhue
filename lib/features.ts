/**
 * 기능 켜고 끄기: 다 만들어 두고 써 보면서 고르기 위한 설정 (이 브라우저에만 저장)
 */
export type FeatureId = "memoQuestion" | "reads" | "aiMood" | "dataMotion" | "coverPattern" | "aiFriend" | "rising" | "monthAi";

export const FEATURES: { id: FeatureId; label: string; desc: string }[] = [
  { id: "memoQuestion", label: "메모와 실제 질문 잇기", desc: "내가 쓴 메모와 가장 닮은, 사람들이 AI에게 실제로 한 질문을 보여 줘요" },
  { id: "reads", label: "오늘 읽어 볼 글", desc: "AI가 답할 때 참고한 글을 읽을거리로 추천해요" },
  { id: "aiMood", label: "감정에 맞춰 AI 의견 고르기", desc: "불안·지친 날은 AI들이 입을 모은 곳, 설레는 날은 AI마다 다르게 꼽은 곳" },
  { id: "dataMotion", label: "데이터가 움직임을 정하기", desc: "AI 의견이 엇갈릴수록 화면이 크게 출렁여요" },
  { id: "coverPattern", label: "표지에 데이터 무늬", desc: "한 활동의 AI 추천 비율을 표지 무늬로 새겨요" },
  { id: "aiFriend", label: "오늘의 AI 친구", desc: "AI 하나를 골라 그 AI가 꼽은 곳을 보여 줘요" },
  { id: "rising", label: "이번 주 새로 떠오른 이름", desc: "지난주보다 AI 추천에 새로 들어오거나 오른 곳" },
  { id: "monthAi", label: "내 한 달과 AI의 한 달", desc: "한 달 돌아보기에서 내가 한 활동의 AI 추천 변화를 함께 보여 줘요" },
];

export type Features = Record<FeatureId, boolean>;
export const DEFAULT_FEATURES: Features = Object.fromEntries(FEATURES.map((f) => [f.id, true])) as Features;

const KEY = "todays-cover:features:v1";
export const FEATURES_EVENT = "todays-cover:features";

export function readFeatures(): Features {
  try {
    return { ...DEFAULT_FEATURES, ...JSON.parse(window.localStorage.getItem(KEY) ?? "{}") };
  } catch {
    return DEFAULT_FEATURES;
  }
}

export function writeFeatures(f: Features) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(f));
  } catch {}
  window.dispatchEvent(new CustomEvent(FEATURES_EVENT));
}
