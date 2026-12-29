import type { CategoryData } from "./types";

/**
 * 가짜 샘플 데이터: API 키가 없을 때 화면을 확인하는 용도.
 * 브랜드 이름은 모두 지어낸 것이고, 화면에 '샘플 데이터'라고 표시된다.
 */
const AIS = [
  ["chatgpt", "ChatGPT"],
  ["gemini", "Gemini"],
  ["claude", "Claude"],
  ["perplexity", "Perplexity"],
  ["naver", "네이버"],
  ["copilot", "Copilot"],
] as const;

function seeded(key: string) {
  let h = 2166136261;
  for (const ch of key) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

export function sampleCategory(key: string): CategoryData {
  const rnd = seeded(key);
  const names = ["샘플 브랜드 가", "샘플 브랜드 나", "샘플 브랜드 다", "샘플 브랜드 라", "샘플 브랜드 마", "샘플 브랜드 바"];
  const rows = names.map((name, i) => ({
    id: `s${i}`,
    name,
    rank: i + 1,
    cells: AIS.map(([id]) => {
      const trials = 20;
      const base = Math.max(0, 0.75 - i * 0.12 + (rnd() - 0.5) * 0.4);
      return { model_id: id, trials, mentions: Math.round(trials * Math.min(1, base)) };
    }),
  }));
  return {
    key,
    sample: true,
    matrix: { surfaces: AIS.map(([id, name]) => ({ model_id: id, name, role: "scored" as const, weight: 1 })), rows },
    rankings: {
      week_start: "2026-12-20",
      rankings: names.map((name, i) => ({ id: `s${i}`, slug: `sample-${i}`, name, rank: i + 1, previous_rank: i === 3 ? 6 : i === 5 ? null : i + 1 })),
    },
    questions: {
      questions: [
        { id: "q1", slug: "sample-q1", text: "(샘플) 요즘 지칠 때 도움이 되는 곳 추천해 줘" },
        { id: "q2", slug: "sample-q2", text: "(샘플) 잠이 안 올 때 뭘 하면 좋을까" },
        { id: "q3", slug: "sample-q3", text: "(샘플) 기분 전환하기 좋은 곳 알려 줘" },
        { id: "q4", slug: "sample-q4", text: "(샘플) 혼자서 쉬기 좋은 방법 추천" },
      ],
    },
    history: {
      weeks: ["2026-11-01", "2026-11-08", "2026-11-15", "2026-11-22", "2026-11-29", "2026-12-06", "2026-12-13", "2026-12-20"].map((w) => ({ week_start: w })),
      entities: names.slice(0, 5).map((name, i) => ({ id: `s${i}`, slug: `sample-${i}`, name, current_rank: i + 1 })),
      points: names.slice(0, 5).flatMap((_, i) =>
        ["2026-11-01", "2026-11-08", "2026-11-15", "2026-11-22", "2026-11-29", "2026-12-06", "2026-12-13", "2026-12-20"].map((w, j) => ({ week_start: w, entity_id: `s${i}`, rank: Math.max(1, i + 1 + ((i + j) % 3) - 1) })),
      ),
    },
    citations: {
      week_start: "2026-12-20",
      domains: [
        { domain: "example.com", responses: 12, urls: [{ url: "https://example.com/sample-article", title: "(샘플) 마음이 지칠 때 읽는 글", responses: 4 }] },
        { domain: "example.org", responses: 8 },
      ],
    },
  };
}
