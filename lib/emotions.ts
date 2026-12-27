/**
 * 감정 8가지: 색, 움직임, 어울리는 활동(처방 후보)
 * 색은 화면 배경·표지에 쓰고, motion 은 배경 움직임의 종류다.
 */

export type EmotionId = "joy" | "flutter" | "calm" | "bored" | "tired" | "anxious" | "sad" | "angry";

export type Motion = "bounce" | "sparkle" | "drift" | "sway" | "sink" | "jitter" | "rain" | "pulse";

export type Emotion = {
  id: EmotionId;
  label: string;
  /** 고를 때 보이는 한 줄 */
  hint: string;
  /** 메인 색 (표지의 바탕) */
  color: string;
  /** 화면 배경용 옅은 색 */
  soft: string;
  /** 글자용 진한 색 */
  ink: string;
  motion: Motion;
  /** 기분 점수: 한 달 돌아보기에서 '다음 날 나아졌나'를 잴 때 쓴다 */
  valence: number;
  /** 처방 후보 활동 (앞쪽일수록 먼저) */
  activities: string[];
  /** 처방 카드 위에 보이는 말 */
  care: string;
  /** 이 감정일 때 AI 추천을 어떻게 고를지: 모두가 꼽은 곳(안심) / AI마다 다른 곳(새로움) */
  pick: "consensus" | "variety";
};

export const EMOTIONS: Emotion[] = [
  {
    id: "joy",
    label: "기쁨",
    hint: "좋은 일이 있었어요",
    color: "#F5B83D",
    soft: "#FFF4DA",
    ink: "#7A5200",
    motion: "bounce",
    valence: 2,
    activities: ["flower", "cafe", "travel", "boardgame", "drawing", "sweets"],
    care: "좋은 기분을 오래 남겨 볼까요",
    pick: "variety",
  },
  {
    id: "flutter",
    label: "설렘",
    hint: "두근거리고 기대돼요",
    color: "#F07C8A",
    soft: "#FFE9EC",
    ink: "#8A2232",
    motion: "sparkle",
    valence: 2,
    activities: ["fragrance", "flower", "travel", "cafe", "instrument", "icecream"],
    care: "설레는 마음에 새로운 걸 더해 봐요",
    pick: "variety",
  },
  {
    id: "calm",
    label: "평온",
    hint: "마음이 잔잔해요",
    color: "#7FBF9A",
    soft: "#E8F5EC",
    ink: "#1F5A37",
    motion: "drift",
    valence: 1,
    activities: ["tea", "reading", "journal", "yoga", "music", "camping"],
    care: "잔잔한 하루를 그대로 이어 가요",
    pick: "consensus",
  },
  {
    id: "bored",
    label: "심심함",
    hint: "뭘 해도 시큰둥해요",
    color: "#C2A878",
    soft: "#F6F0E4",
    ink: "#5E4A22",
    motion: "sway",
    valence: 0,
    activities: ["climbing", "boardgame", "webtoon", "drawing", "instrument", "running"],
    care: "평소 안 하던 걸 하나 해 봐요",
    pick: "variety",
  },
  {
    id: "tired",
    label: "지침",
    hint: "몸도 마음도 무거워요",
    color: "#9D8FCC",
    soft: "#EFECF8",
    ink: "#3E3373",
    motion: "sink",
    valence: -1,
    activities: ["sleep", "spa", "tea", "meditation", "music", "massage"],
    care: "오늘은 힘을 빼고 쉬어요",
    pick: "consensus",
  },
  {
    id: "anxious",
    label: "불안",
    hint: "마음이 자꾸 조마조마해요",
    color: "#6FA3B5",
    soft: "#E6F1F5",
    ink: "#1D4C5C",
    motion: "jitter",
    valence: -1.5,
    activities: ["meditation", "journal", "yoga", "tea", "running", "counseling"],
    care: "숨을 고르고 마음을 붙잡아요",
    pick: "consensus",
  },
  {
    id: "sad",
    label: "우울",
    hint: "기운이 없고 가라앉아요",
    color: "#5877B5",
    soft: "#E7ECF7",
    ink: "#1E3567",
    motion: "rain",
    valence: -2,
    activities: ["flower", "music", "sweets", "cafe", "journal", "counseling"],
    care: "작은 것 하나로 나를 챙겨요",
    pick: "consensus",
  },
  {
    id: "angry",
    label: "화남",
    hint: "속에서 열이 올라요",
    color: "#E0604F",
    soft: "#FCE9E6",
    ink: "#7E1F13",
    motion: "pulse",
    valence: -1.5,
    activities: ["gym", "climbing", "running", "journal", "icecream", "music"],
    care: "쌓인 열을 몸으로 풀어요",
    pick: "consensus",
  },
];

export const EMOTION: Record<EmotionId, Emotion> = Object.fromEntries(EMOTIONS.map((e) => [e.id, e])) as Record<EmotionId, Emotion>;

export const isEmotionId = (v: unknown): v is EmotionId => typeof v === "string" && v in EMOTION;

/** 강도(1~3)를 반영한 기분 점수 */
export const moodScore = (id: EmotionId, intensity: number) => EMOTION[id].valence * (0.6 + 0.2 * intensity);
