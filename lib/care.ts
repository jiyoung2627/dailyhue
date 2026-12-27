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
