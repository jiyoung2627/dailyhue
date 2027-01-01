import "server-only";

import { ACTIVITY, type Activity } from "./activities";
import { steadyOf, toCare } from "./care";
import type { Care, CategoryData } from "./types";
import { EMOTIONS, type Emotion } from "./emotions";
import { getCategoryLite } from "./genrank";
import { josa } from "./format";
/** '이름'+조사 (따옴표 밖에 조사) */
const q = (w: string, pair: "은/는" | "을/를") => `'${w}'${josa(w, pair).slice(w.length)}`;

/**
 * 첫 화면 '이번 주 데이터로 본 처방': 감정마다 대표 처방 하나를 GenRank.com 실제 응답으로 미리 보여 주고,
 * 그 응답들에서 이번 주에만 보이는 사실(가장 한목소리인 처방, 가장 갈린 처방, 가장 크게 떠오른 곳)을 근거와 함께 찾는다.
 * 감정 8개 × (순위, AI별 추천) 2번 = 16번 호출, 사흘 캐시. 일부가 실패하면 그 줄만 뺀다.
 */
export type InsightRow = {
  emotion: Emotion;
  activity: Activity;
  week: string | null;
  aiCount: number;
  mode: "consensus" | "variety";
  pick: { name: string; slug: string | null; share: number; topOf: number };
  picks: number; // 이 곳을 1등으로 꼽은 AI 수
  sample: boolean;
};
/** 이번 주 발견 하나. text: 이름과 숫자가 들어간 한 문장, detail: 비교해 본 내용, how: 이 사실을 알려면 무엇을 나란히 놓아야 하는지 */
export type Fact = { kind: "agree" | "split" | "rise" | "unique" | "gem" | "steady"; row: InsightRow; text: string; name: string; slug: string | null; detail: string; how: string };
/** 업종마다 AI들이 얼마나 같은 1등을 꼽았나 (같은 질문에 대한 AI 6곳의 합의 정도를 업종끼리 견줌) */
export type AgreeLine = { row: InsightRow; same: number; of: number; top: string; slug: string | null };
/** 이번 달 우표 주제: 지난 4주 동안 AI 추천이 가장 활발하게 바뀐 처방 업종 */
export type Theme = {
  month: string; // YYYY-MM
  activityId: string;
  title: string;
  thing: string;
  categoryKey: string;
  categoryName: string;
  color: string;
  newcomers: number; // 4주 사이 상위 5곳에 새로 들어온 수
  moves: number; // 주마다 순위가 바뀐 횟수
  mover: { name: string; slug: string | null; from: number | null; to: number } | null;
  weeks: [string, string] | null; // 비교한 첫 주·마지막 주
};
export type Insights = { rows: InsightRow[]; facts: Fact[]; week: string | null; sample: boolean; theme: Theme | null; agreeScale: AgreeLine[] };

/** 받침이 있으면 '이에요', 없으면 '예요' */
const ieyo = (w: string) => {
  const c = w.charCodeAt(w.length - 1);
  return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 !== 0 ? "이에요" : "예요";
};

function pickActivities(): { emotion: Emotion; activity: Activity }[] {
  const used = new Set<string>();
  return EMOTIONS.map((e) => {
    const id = e.activities.find((x) => !used.has(x) && ACTIVITY[x] && !ACTIVITY[x].careful) ?? e.activities[0];
    used.add(id);
    return { emotion: e, activity: ACTIVITY[id] };
  });
}

export async function weeklyInsights(): Promise<Insights | null> {
  const plan = pickActivities();
  const cares = await Promise.all(
    plan.map(async (p) => {
      try {
        const d = await getCategoryLite(p.activity.categoryKey);
        return { ...p, d, care: toCare(d) };
      } catch {
        return null;
      }
    }),
  );
  const ok = cares.filter((x): x is { emotion: Emotion; activity: Activity; d: CategoryData; care: Care } => !!x && x.care.brands.length > 0);
  if (!ok.length) return null;

  const rows: InsightRow[] = ok.map(({ emotion, activity, care }) => {
    const mode = emotion.pick;
    const list = mode === "variety" && care.variety.length ? care.variety : care.consensus.length ? care.consensus : care.brands;
    const b = list[0];
    return {
      emotion,
      activity,
      week: care.week,
      aiCount: care.aiCount,
      mode,
      pick: { name: b.name, slug: b.slug, share: b.share, topOf: b.topOf },
      picks: care.friends.filter((f) => f.pick === b.name).length,
      sample: care.sample,
    };
  });

  const facts: Fact[] = [];
  // ── 여러 업종을 가로질러 AI끼리 비교해야만 보이는 사실 (GenRank.com 한 페이지에서는 바로 안 보인다)
  // 4) 가장 독특한 AI: 업종마다 다른 AI들 다수와 다른 곳을 1등으로 꼽은 횟수가 가장 많은 AI
  const odd = new Map<string, { aiName: string; n: number; ex?: { x: (typeof ok)[number]; mine: string; mineSlug: string | null; most: string } }>();
  for (const x of ok) {
    const count = new Map<string, number>();
    for (const f of x.care.friends) if (f.pick) count.set(f.pick, (count.get(f.pick) ?? 0) + 1);
    const top = [...count.entries()].sort((a, b) => b[1] - a[1])[0];
    if (!top || top[1] < 2) continue; // 다수가 없으면 '다르다'고 할 수 없다
    for (const f of x.care.friends) {
      if (!f.pick || f.pick === top[0]) continue;
      const o = odd.get(f.modelId) ?? { aiName: f.aiName, n: 0 };
      o.n += 1;
      o.ex ??= { x, mine: f.pick, mineSlug: f.pickSlug, most: top[0] };
      odd.set(f.modelId, o);
    }
  }
  const uniq = [...odd.values()].sort((a, b) => b.n - a.n)[0];
  if (uniq && uniq.n >= 2 && uniq.ex) {
    const row = rows.find((r) => r.activity.id === uniq.ex!.x.activity.id)!;
    facts.push({
      kind: "unique",
      row,
      text: `${josa(uniq.aiName, "은/는")} 업종 ${ok.length}개 중 ${uniq.n}개에서 다른 AI들과 혼자 다른 1등을 골랐어요.`,
      name: uniq.ex.mine,
      slug: uniq.ex.mineSlug,
      detail: `'${uniq.ex.x.activity.categoryName}'에서 다른 AI 다수는 ${q(uniq.ex.most, "을/를")} 1등으로 꼽았는데, ${uniq.aiName}만 이곳을 골랐어요`,
      how: `업종 ${ok.length}개 × AI ${uniq.ex.x.care.aiCount}곳의 1등을 한 표에 놓고 견줘야 보여요`,
    });
  }
  // 5) 한 AI만 강하게 미는 숨은 곳: 한 AI는 자주 말하는데 나머지 AI는 거의 말하지 않는 이름
  let gem: { x: (typeof ok)[number]; name: string; slug: string | null; ai: string; hi: number; others: number } | null = null;
  for (const x of ok) {
    const surfaces = x.d.matrix?.surfaces.filter((s0) => s0.role === "scored") ?? [];
    const slugOf = new Map((x.d.rankings?.rankings ?? []).map((r) => [r.name, r.slug]));
    for (const r of x.d.matrix?.rows ?? []) {
      const rates = surfaces
        .map((s0) => {
          const c = r.cells.find((c0) => c0.model_id === s0.model_id);
          return c && c.trials > 0 ? { ai: s0.name, rate: c.mentions / c.trials } : null;
        })
        .filter((v): v is { ai: string; rate: number } => !!v)
        .sort((a, b) => b.rate - a.rate);
      if (rates.length < 3) continue;
      const [first, second] = rates;
      if (first.rate >= 0.4 && second.rate <= 0.1 && (!gem || first.rate > gem.hi)) {
        gem = { x, name: r.name, slug: slugOf.get(r.name) ?? r.slug ?? null, ai: first.ai, hi: first.rate, others: rates.length - 1 };
      }
    }
  }
  if (gem) {
    const row = rows.find((r) => r.activity.id === gem!.x.activity.id)!;
    facts.push({
      kind: "gem",
      row,
      text: `${q(gem.name, "은/는")} ${gem.ai}만 10번 중 ${Math.round(gem.hi * 10)}번 꼽고, 다른 AI ${gem.others}곳은 거의 꼽지 않았어요.`,
      name: gem.name,
      slug: gem.slug,
      detail: `'${gem.x.activity.categoryName}' 순위표에선 잘 보이지 않는, 한 AI만 미는 숨은 곳이에요`,
      how: `AI마다 10번씩 물은 언급 횟수를 나란히 놓아야 보여요`,
    });
  }

  // 6) 가장 오래 1위를 지킨 곳: 지난 8주 순위 흐름(history)에서 1위를 가장 많이 한 이름
  let steady: { x: (typeof ok)[number]; s: NonNullable<ReturnType<typeof steadyOf>> } | null = null;
  for (const x of ok) {
    const h = x.d.history;
    if (!h?.entities?.length) continue;
    for (const ent of h.entities) {
      const st = steadyOf(x.d, ent.name);
      if (st && st.top1 > 0 && (!steady || st.top1 > steady.s.top1)) steady = { x, s: st };
    }
  }
  if (steady && steady.s.top1 >= Math.max(4, steady.s.weeks - 2)) {
    const row = rows.find((r) => r.activity.id === steady!.x.activity.id)!;
    facts.push({
      kind: "steady",
      row,
      text: `${q(steady.s.name, "은/는")} ${steady.s.weeks}주 중 ${steady.s.top1}주 동안 '${steady.x.activity.categoryName}' AI 언급 1위였어요.`,
      name: steady.s.name,
      slug: steady.s.slug,
      detail: `처방 업종 ${ok.length}개 가운데 1위를 가장 오래 지킨 곳이에요. 한 주 반짝이 아니라 꾸준히 추천받아요`,
      how: `업종 ${ok.length}개의 ${steady.s.weeks}주 순위 흐름을 모두 훑어야 보여요`,
    });
  }

  // 1) AI들이 가장 한목소리를 낸 처방: 1등 브랜드를 1등으로 꼽은 AI 비율이 가장 높은 업종
  const byAgree = ok
    .map((x) => ({ x, top: x.care.brands.reduce((m, b) => (b.topOf > m.topOf ? b : m), x.care.brands[0]) }))
    .sort((a, b) => b.top.topOf / (b.x.care.aiCount || 1) - a.top.topOf / (a.x.care.aiCount || 1));
  const agree = byAgree[0];
  if (agree && agree.top.topOf > 0) {
    const row = rows.find((r) => r.activity.id === agree.x.activity.id)!;
    facts.push({
      kind: "agree",
      row,
      text: `'${agree.x.activity.categoryName}'에선 AI ${agree.x.care.aiCount}곳 중 ${agree.top.topOf}곳이 같은 1등 ${q(agree.top.name, "을/를")} 꼽았어요.`,
      name: agree.top.name,
      slug: agree.top.slug,
      detail: `처방 업종 ${ok.length}개 가운데 AI들의 답이 가장 한목소리였어요. 그래서 ${q(agree.x.activity.title, "은/는")} 망설일 때 고르기 쉬워요`,
      how: `업종마다 AI ${agree.x.care.aiCount}곳의 1등이 얼마나 겹치는지 세어 견줘야 보여요`,
    });
  }
  // 2) 가장 의견이 갈린 처방: AI마다 1등으로 꼽은 곳이 가장 여러 곳으로 나뉜 업종
  const bySplit = ok
    .map((x) => ({ x, n: new Set(x.care.friends.map((f) => f.pick).filter(Boolean)).size }))
    .sort((a, b) => b.n - a.n);
  const split = bySplit[0];
  if (split && split.n >= 3 && split.x.activity.id !== agree?.x.activity.id) {
    const row = rows.find((r) => r.activity.id === split.x.activity.id)!;
    const first = split.x.care.friends.find((f) => f.pick);
    facts.push({
      kind: "split",
      row,
      text: `'${split.x.activity.categoryName}'에선 AI ${split.x.care.aiCount}곳의 1등이 ${split.n}곳으로 갈렸어요.`,
      name: first?.pick ?? split.x.care.brands[0].name,
      slug: first?.pickSlug ?? split.x.care.brands[0].slug,
      detail: `한 AI에게만 물으면 ${split.n}가지 중 하나만 듣게 돼요. 예를 들어 ${first?.aiName ?? "한 AI"}의 1등은 이곳이에요`,
      how: `같은 질문에 대한 AI ${split.x.care.aiCount}곳의 답을 나란히 놓아야 보여요`,
    });
  }
  // 3) 가장 크게 떠오른 곳: 지난주보다 AI 언급 순위가 가장 많이 오른 이름
  const rises = ok
    .flatMap((x) => x.care.rising.filter((r) => r.previous !== null).map((r) => ({ x, r, gain: (r.previous as number) - r.rank })))
    .sort((a, b) => b.gain - a.gain);
  const rise = rises[0];
  if (rise && rise.gain > 0) {
    const row = rows.find((r) => r.activity.id === rise.x.activity.id)!;
    facts.push({
      kind: "rise",
      row,
      text: `${q(rise.r.name, "은/는")} '${rise.x.activity.categoryName}'에서 지난주 ${rise.r.previous}위 → 이번 주 ${rise.r.rank}위로 올랐어요.`,
      name: rise.r.name,
      slug: rise.r.slug,
      detail: `처방 업종 ${ok.length}개에서 이번 주 가장 크게 오른 곳이에요`,
      how: `업종 ${ok.length}개의 지난주와 이번 주 순위를 모두 견줘야 보여요`,
    });
  }

  // 합의 지도: 업종마다 같은 1등을 꼽은 AI 수 → 가장 한목소리인 업종부터 가장 갈린 업종까지
  const agreeScale: AgreeLine[] = byAgree
    .filter((v) => v.top)
    .map((v) => ({ row: rows.find((r) => r.activity.id === v.x.activity.id)!, same: v.top.topOf, of: v.x.care.aiCount, top: v.top.name, slug: v.top.slug }))
    .filter((v) => v.row);
  // 발견은 '놀라운 순서'로: 혼자 다른 AI, 숨은 곳, 갈린 곳이 먼저
  const order = ["unique", "gem", "split", "agree", "steady", "rise"];
  facts.sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind));
  // 같은 업종 이야기가 겹치지 않게 업종마다 발견 하나만
  const seenCat = new Set<string>();
  const uniqFacts = facts.filter((f) => !seenCat.has(f.row.activity.id) && seenCat.add(f.row.activity.id));
  const week = rows.map((r) => r.week).filter(Boolean).sort().pop() ?? null;
  return { agreeScale, rows, facts: uniqFacts, week, sample: rows.some((r) => r.sample), theme: pickTheme(ok.map((x) => ({ activity: x.activity, d: x.d })), week) };
}

/**
 * 이번 달 우표 주제 고르기: 업종마다 지난 4주 순위 흐름(GenRank history)에서
 * 상위 5곳에 새로 들어온 수 × 3 + 주마다 순위가 바뀐 횟수 가 가장 큰 업종.
 * '사람들이 많이 찾은 것'이 아니라 'AI 추천이 가장 많이 바뀐 것'이다 (GenRank는 AI의 답을 잰다).
 */
/** 한국 시간 기준 이번 달 (YYYY-MM) */
const kstMonth = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 7);

export function pickTheme(list: { activity: Activity; d: CategoryData }[], week: string | null): Theme | null {
  let best: (Theme & { score: number }) | null = null;
  for (const { activity, d } of list) {
    const h = d.history;
    if (!h?.weeks?.length || !h.points?.length) continue;
    const weeks = h.weeks.map((w) => w.week_start).sort().slice(-4);
    if (weeks.length < 2) continue;
    const rankAt = (id: string, w: string) => h.points.find((p) => p.entity_id === id && p.week_start === w)?.rank ?? null;
    const top5 = (w: string) => new Set(h.points.filter((p) => p.week_start === w && p.rank <= 5).map((p) => p.entity_id));
    const first = top5(weeks[0]);
    const last = top5(weeks[weeks.length - 1]);
    const newcomers = [...last].filter((id) => !first.has(id)).length;
    let moves = 0;
    for (let i = 1; i < weeks.length; i++) {
      for (const e of h.entities) {
        const a = rankAt(e.id, weeks[i - 1]);
        const b = rankAt(e.id, weeks[i]);
        if (a !== null && b !== null && a !== b) moves++;
      }
    }
    let mover: Theme["mover"] = null;
    let gainBest = 0;
    for (const e of h.entities) {
      const to = rankAt(e.id, weeks[weeks.length - 1]);
      if (to === null) continue;
      const from = rankAt(e.id, weeks[0]);
      const gain = (from ?? 6) - to;
      if (gain > gainBest) {
        gainBest = gain;
        mover = { name: e.name, slug: e.slug ?? null, from, to };
      }
    }
    const score = newcomers * 3 + moves;
    if (!best || score > best.score) {
      best = {
        score,
        month: kstMonth(),
        activityId: activity.id,
        title: activity.title,
        thing: activity.thing,
        categoryKey: activity.categoryKey,
        categoryName: activity.categoryName,
        color: activity.color,
        newcomers,
        moves,
        mover,
        weeks: [weeks[0], weeks[weeks.length - 1]],
      };
    }
  }
  if (!best || best.score === 0) return null;
  const { score: _s, ...theme } = best;
  return theme;
}
