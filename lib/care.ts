import type { AiFriend, Brand, CategoryData, Care, ReadItem, Rising } from "./types";

/**
 * GenRank.com 응답을 처방 카드에 쓰는 값으로 바꾼다 (서버에서 실행, 순수 함수).
 * 순위표를 그대로 넘기지 않고, 감정 처방에 필요한 값만 계산해서 넘긴다.
 */
export function toCare(d: CategoryData): Care {
  const surfaces = d.matrix?.surfaces.filter((s) => s.role === "scored") ?? [];
  const rows = [...(d.matrix?.rows ?? [])].sort((a, b) => a.rank - b.rank);
  const ai = surfaces.filter((s) => rows.some((r) => r.cells.some((c) => c.model_id === s.model_id && c.trials > 0)));
  const slugOf = new Map((d.rankings?.rankings ?? []).map((r) => [r.name, r.slug]));

  // AI마다 가장 많이 언급한 브랜드
  const friends: AiFriend[] = ai.map((s) => {
    let best = -1;
    let pick: string | null = null;
    for (const r of rows) {
      const c = r.cells.find((x) => x.model_id === s.model_id);
      if (!c || c.trials <= 0) continue;
      const rate = c.mentions / c.trials;
      if (rate > best + 1e-9) {
        best = rate;
        pick = r.name;
      }
    }
    return { modelId: s.model_id, aiName: s.name, pick, pickSlug: pick ? (slugOf.get(pick) ?? null) : null };
  });

  const brands: Brand[] = rows
    .map((r) => {
      const rates = ai.map((s) => {
        const c = r.cells.find((x) => x.model_id === s.model_id);
        return c && c.trials > 0 ? c.mentions / c.trials : 0;
      });
      return {
        name: r.name,
        slug: slugOf.get(r.name) ?? r.slug ?? null,
        share: rates.length ? rates.reduce((a, b) => a + b, 0) / rates.length : 0,
        topOf: friends.filter((f) => f.pick === r.name).length,
      };
    })
    .filter((b) => b.share > 0)
    .sort((a, b) => b.share - a.share || a.name.localeCompare(b.name, "ko"))
    .slice(0, 6);

  const aiCount = ai.length;
  const leaderTop = brands.length ? Math.max(...brands.map((b) => b.topOf)) : 0;
  const agreement = aiCount ? leaderTop / aiCount : 0;

  // 안심: 절반 이상의 AI가 1등으로 꼽았거나, 언급률이 높은 순 상위
  const consensus = brands.filter((b) => b.topOf * 2 >= aiCount && b.topOf > 0);
  const consensusList = (consensus.length ? consensus : brands.slice(0, 2)).slice(0, 3);
  // 새로움: 1등으로 꼽은 AI가 한두 곳뿐인 브랜드 + 상위가 아닌 곳
  const variety = brands.filter((b) => !consensusList.includes(b) && (b.topOf === 1 || b.topOf === 0)).slice(0, 3);

  const rising: Rising[] = (d.rankings?.rankings ?? [])
    .filter((r) => r.previous_rank === null || r.previous_rank > r.rank)
    .sort((a, b) => gain(b) - gain(a) || a.rank - b.rank)
    .slice(0, 3)
    .map((r) => ({ name: r.name, slug: r.slug, rank: r.rank, previous: r.previous_rank }));

  const urls = [...(d.citations?.urls ?? []), ...(d.citations?.domains ?? []).flatMap((x) => x.urls ?? [])];
  const seen = new Set<string>();
  const reads: ReadItem[] = [];
  // '읽어 볼 글'이니 쇼핑·상품 페이지와 GenRank.com 자기 페이지는 빼고, 블로그·기사·영상 같은 글만
  const SHOP = /(shopping|smartstore|coupang|11st|gmarket|auction|ssg\.com|lotteon|musinsa|oliveyoung|mall\.|mall\b|\/product|\/goods|\/item|\/outlink|genrank\.com)/i;
  for (const u of urls) {
    if (!u?.url || seen.has(u.url) || !/^https?:\/\//.test(u.url) || SHOP.test(u.url)) continue;
    seen.add(u.url);
    const domain = u.domain ?? safeHost(u.url);
    reads.push({ url: u.url, title: (u.title ?? "").trim() || domain, domain });
    if (reads.length >= 4) break;
  }

  return {
    key: d.key,
    week: d.rankings?.week_start ?? d.citations?.week_start ?? null,
    sample: d.sample,
    aiCount,
    brands,
    agreement,
    consensus: consensusList,
    variety,
    friends,
    rising,
    questions: (d.questions?.questions ?? []).map((q) => ({ text: q.text, slug: q.slug })),
    reads,
    readDomains: (d.citations?.domains ?? []).map((x) => x.domain).filter((x) => !SHOP_DOMAIN.test(x)).slice(0, 4),
    steady: steadyOf(d, brands[0]?.name ?? null),
  };
}

/** 지난 몇 주 동안 이 이름이 몇 번 3위 안·1위에 들었나 (GenRank history) */
export function steadyOf(d: CategoryData, name: string | null): Care["steady"] {
  const h = d.history;
  if (!h || !name || !h.weeks?.length) return null;
  const ent = h.entities.find((e) => e.name === name);
  if (!ent) return null;
  const weeks = [...h.weeks].map((w) => w.week_start).sort();
  const ranks = weeks.map((w) => h.points.find((p) => p.entity_id === ent.id && p.week_start === w)?.rank ?? null);
  return {
    name,
    slug: ent.slug ?? null,
    weeks: weeks.length,
    top3: ranks.filter((r) => r !== null && r <= 3).length,
    top1: ranks.filter((r) => r === 1).length,
    ranks,
  };
}

const SHOP_DOMAIN = /(shopping|smartstore|coupang|11st|gmarket|auction|ssg\.com|lotteon|mall|genrank\.com)/i;

const gain = (r: { rank: number; previous_rank: number | null }) => (r.previous_rank === null ? 100 : r.previous_rank - r.rank);

function safeHost(u: string) {
  try {
    return new URL(u).hostname.replace(/^www\./, "");
  } catch {
    return u;
  }
}

/** 브랜드 한 곳: AI마다 이 이름을 말한 비율 (같은 업종 응답에서 계산, API를 더 부르지 않는다) */
export type BrandDetail = {
  name: string;
  slug: string;
  share: number;
  rank: number | null;
  previous: number | null;
  perAi: { aiName: string; rate: number; isTop: boolean }[];
  others: { name: string; slug: string }[];
};

export function brandDetail(d: CategoryData, slug: string): BrandDetail | null {
  const care = toCare(d);
  const surfaces = d.matrix?.surfaces.filter((s) => s.role === "scored") ?? [];
  const rankings = d.rankings?.rankings ?? [];
  const slugOf = new Map(rankings.map((r) => [r.name, r.slug]));
  const row = (d.matrix?.rows ?? []).find((r) => (slugOf.get(r.name) ?? r.slug) === slug);
  const ranked = rankings.find((r) => r.slug === slug);
  if (!row && !ranked) return null;
  const name = row?.name ?? ranked!.name;
  const perAi = surfaces
    .map((s) => {
      const c = row?.cells.find((x) => x.model_id === s.model_id);
      return { aiName: s.name, rate: c && c.trials > 0 ? c.mentions / c.trials : 0, isTop: care.friends.some((f) => f.modelId === s.model_id && f.pick === name), has: !!c && c.trials > 0 };
    })
    .filter((x) => x.has)
    .map(({ has: _h, ...x }) => x)
    .sort((a, b) => b.rate - a.rate);
  const share = care.brands.find((b) => b.name === name)?.share ?? (perAi.length ? perAi.reduce((a, b) => a + b.rate, 0) / perAi.length : 0);
  const others = care.brands.filter((b) => b.name !== name && b.slug).map((b) => ({ name: b.name, slug: b.slug! }));
  return { name, slug, share, rank: ranked?.rank ?? null, previous: ranked?.previous_rank ?? null, perAi, others };
}
