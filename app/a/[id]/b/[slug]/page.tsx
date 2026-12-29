import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { cache } from "react";
import { ACTIVITY } from "@/lib/activities";
import { brandDetail, steadyOf } from "@/lib/care";
import { EMOTIONS } from "@/lib/emotions";
import { gr, josa, weekLabel } from "@/lib/format";
import { friendlyError, getCategoryData } from "@/lib/genrank";

export const revalidate = 259200; // 사흘 캐시: 처방 페이지와 같은 응답을 다시 써서 API를 더 부르지 않는다

type P = { params: Promise<{ id: string; slug: string }> };

export function generateStaticParams() {
  return [];
}

const dec = (s: string) => {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
};

const load = cache(async (id: string, slug: string) => {
  const a = ACTIVITY[id];
  if (!a) return null;
  try {
    const d = await getCategoryData(a.categoryKey);
    const b = brandDetail(d, slug);
    return { a, b, steady: b ? steadyOf(d, b.name) : null, week: d.rankings?.week_start ?? null, sample: d.sample, error: "" };
  } catch (e) {
    return { a, b: null, steady: null, week: null, sample: false, error: friendlyError(e) };
  }
});

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { id, slug } = await params;
  const r = await load(id, dec(slug));
  if (!r) return { title: "찾을 수 없어요" };
  const name = r.b?.name ?? dec(slug);
  const title = `${name} — AI들이 '${r.a.title}' 처방으로 꼽은 ${r.a.thing}`;
  const description = r.b
    ? `AI ${r.b.perAi.length}곳에 물었을 때 ${josa(name, "을/를")} 10번 중 평균 ${Math.round(r.b.share * 10)}번 말했어요. AI마다 얼마나 자주 꼽았는지 보여 줘요. 출처: GenRank.com`
    : `${name}에 대한 AI 추천 데이터. 출처: GenRank.com`;
  return { title, description, alternates: { canonical: `/a/${id}/b/${slug}` }, openGraph: { title, description } };
}

export default async function BrandPage({ params }: P) {
  const { id, slug } = await params;
  const r = await load(id, dec(slug));
  if (!r) notFound();
  const { a, b, error } = r;
  if (!b && !error) notFound();
  const feels = EMOTIONS.filter((e) => e.activities.includes(a.id));

  return (
    <article className="act" style={{ ["--act" as string]: a.color }}>
      <p className="act-kicker">
        <Link href="/">Daily Hue</Link> · <Link href={`/a/${a.id}`}>{a.title}</Link>
      </p>
      {error && (
        <p className="care-error">
          {error} <Link href={`/a/${a.id}/b/${slug}`}>다시 불러오기</Link>
        </p>
      )}
      {b && (
        <>
          <h1 className="act-title">
            <span className="care-dot" aria-hidden />
            {b.name}
          </h1>
          <p className="act-why">
            {feels.map((e) => e.label).join(", ")} 날의 처방 &lsquo;{a.title}&rsquo;에서 AI들이 꼽은 곳이에요 ({a.thing}).
          </p>

          <section className="act-sec">
            <h2>AI마다 {josa(b.name, "을/를")} 말한 횟수</h2>
            <p className="act-sub">AI마다 같은 질문을 여러 번 했을 때 이 이름이 나온 비율이에요. AI가 많이 언급했다는 뜻이고, 품질이나 효과의 순위가 아니에요.</p>
            <ul className="bars">
              {b.perAi.map((x) => (
                <li key={x.aiName}>
                  <span>
                    {x.aiName}
                    {x.isTop && <small className="top-tag"> 가장 많이 꼽음</small>}
                  </span>
                  <span className="bar" aria-hidden>
                    <i style={{ width: `${Math.round(x.rate * 100)}%` }} />
                  </span>
                  <span className="bar-n">10번 중 {Math.round(x.rate * 10)}번</span>
                </li>
              ))}
            </ul>
            {b.previous !== null && b.rank !== null && b.previous !== b.rank && (
              <p className="act-sub">지난주보다 AI 언급이 {b.previous > b.rank ? "늘었어요" : "줄었어요"}.</p>
            )}
            {b.previous === null && b.rank !== null && <p className="act-sub">이번 주에 새로 AI 추천에 들어왔어요.</p>}
          </section>

          {r.steady && (
            <section className="act-sec" style={{ ["--act" as string]: a.color }}>
              <h2>지난 {r.steady.weeks}주 동안의 AI 언급 순위</h2>
              <p className="act-sub">
                {r.steady.weeks}주 중 {r.steady.top3}주 동안 3위 안{r.steady.top1 ? `, ${r.steady.top1}주 동안 1위` : ""}였어요. (GenRank.com 주간 순위 흐름)
              </p>
              <ol className="steady-weeks">
                {r.steady.ranks.map((rk, i) => (
                  <li key={i} className={rk === 1 ? "is-1" : rk !== null && rk <= 3 ? "is-3" : ""}>
                    <span>{i === r.steady!.ranks.length - 1 ? "이번 주" : `${r.steady!.ranks.length - 1 - i}주 전`}</span>
                    <b>{rk ? `${rk}위` : "5위 밖"}</b>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {b.others.length > 0 && (
            <section className="act-sec">
              <h2>같은 처방에서 AI들이 함께 꼽은 곳</h2>
              <ul className="other">
                {b.others.map((o) => (
                  <li key={o.slug} style={{ ["--act" as string]: a.color }}>
                    <Link href={`/a/${a.id}/b/${encodeURIComponent(o.slug)}`}>{o.name}</Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <p className="care-src">
            출처:{" "}
            <a href={gr.brand(b.slug)} target="_blank" rel="noopener noreferrer">
              GenRank.com &lsquo;{b.name}&rsquo;
            </a>
            {r.week && <> · {weekLabel(r.week)} 데이터</>}
            {r.sample && <b className="sample-tag"> 샘플 데이터(API 키 없음)</b>}
          </p>
        </>
      )}
      <p>
        <Link href={`/a/${a.id}`} className="btn btn-ghost">
          &lsquo;{a.title}&rsquo; 처방 보기
        </Link>{" "}
        <Link href="/" className="btn btn-main">
          오늘의 감정으로 처방 받기
        </Link>
      </p>
    </article>
  );
}
