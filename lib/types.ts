/** GenRank.com API v2 응답 (쓰는 필드만) */

export type Surface = { model_id: string; name: string; role: "scored" | "observed"; weight: number };
export type MatrixRow = { id: string; name: string; rank: number; slug?: string; cells: { model_id: string; trials: number; mentions: number }[] };
export type Matrix = { surfaces: Surface[]; rows: MatrixRow[] };

export type Rankings = {
  week_start: string;
  rankings: { id: string; slug: string; name: string; rank: number; score?: number; previous_rank: number | null }[];
};

export type Questions = { total?: number; questions: { id: string; slug: string; text: string }[] };

export type CitedUrl = { url: string; title?: string | null; domain?: string; responses?: number };
export type Citations = {
  week_start?: string;
  domains: { domain: string; type?: string; responses: number; urls?: CitedUrl[] }[];
  urls?: CitedUrl[];
};

/** GET /categories/{key}/history: 주마다 상위 N의 순위 */
export type History = {
  weeks: { week_start: string }[];
  entities: { id: string; slug: string; name: string; current_rank: number | null }[];
  points: { week_start: string; entity_id: string; rank: number; score?: number }[];
};

/** GET /questions/{slug}/results: 질문 하나에 대한 AI마다의 실제 답 */
export type QuestionResults = {
  question?: { slug: string; text: string };
  week_start?: string;
  models?: { model_id: string; name?: string }[];
  responses?: { model_id: string; response_text?: string | null; entities?: { name?: string; slug?: string }[]; status?: string }[];
};

export type CategoryData = {
  key: string;
  rankings: Rankings | null;
  matrix: Matrix | null;
  questions: Questions | null;
  citations: Citations | null;
  history?: History | null;
  sample: boolean;
};

/** 오래 추천받은 정도: 대표로 보여 주는 곳이 지난 몇 주 동안 몇 번 3위 안에 들었나 */
export type Steady = { name: string; slug: string | null; weeks: number; top3: number; top1: number; ranks: (number | null)[] };

/** 화면에 보내는 가공된 값 (브라우저로 가는 건 이것뿐) */
export type Brand = {
  name: string;
  slug: string | null;
  /** AI들이 이 브랜드를 언급한 비율의 평균 (0~1) */
  share: number;
  /** 이 브랜드를 가장 많이 꼽은 AI 수 */
  topOf: number;
};

export type AiFriend = { modelId: string; aiName: string; pick: string | null; pickSlug: string | null };

export type Rising = { name: string; slug: string; rank: number; previous: number | null };

export type ReadItem = { url: string; title: string; domain: string };

export type Care = {
  key: string;
  week: string | null;
  sample: boolean;
  aiCount: number;
  /** AI들이 많이 언급한 브랜드 (많은 순, 최대 6) */
  brands: Brand[];
  /** 1등을 같이 꼽은 AI 비율 (0~1): 1이면 한목소리, 낮을수록 엇갈림 */
  agreement: number;
  /** AI 여러 곳이 공통으로 꼽은 곳 (안심 처방) */
  consensus: Brand[];
  /** AI마다 다르게 꼽은 곳 (새로운 처방) */
  variety: Brand[];
  friends: AiFriend[];
  rising: Rising[];
  questions: { text: string; slug: string }[];
  reads: ReadItem[];
  /** 참고 글 주소가 없을 때 보여 줄 사이트 이름 */
  readDomains: string[];
  /** 지난 8주 동안 가장 많이 언급된 곳의 순위 흐름 (GenRank history) */
  steady: Steady | null;
};
