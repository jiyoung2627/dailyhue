import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { cache } from "react";
import { ACTIVITY } from "@/lib/activities";
import { toCare } from "@/lib/care";
import { EMOTIONS } from "@/lib/emotions";
import { gr, josa, weekLabel } from "@/lib/format";
import { friendlyError, getCategoryData, getQuestionResults } from "@/lib/genrank";

export const revalidate = 259200; // 사흘 캐시: 처방 페이지와 같은 응답을 다시 써서 API를 더 부르지 않는다

type P = { params: Promise<{ id: string; slug: string }> };

const clip = (t: string, n: number) => (t.length > n ? `${t.slice(0, n).trim()}…` : t);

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
    const care = toCare(await getCategoryData(a.categoryKey));
    const q = care.questions.find((x) => x.slug === slug) ?? null;
    // 이 질문에 AI마다 실제로 한 답 (못 받아도 페이지는 보여 준다)
    const results = q ? await getQuestionResults(q.slug).catch(() => null) : null;
    return { a, care, q, results, error: "" };
  } catch (e) {
    return { a, care: null, q: null, results: null, error: friendlyError(e) };
  }
});

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { id, slug } = await params;
  const r = await load(id, dec(slug));
  if (!r) return { title: "찾을 수 없어요" };
  const text = r.q?.text ?? "사람들이 AI에게 한 질문";
  const description = `사람들이 AI에게 실제로 한 질문 "${text}". 이 질문이 나온 업종에서 AI들이 많이 꼽은 ${r.a.thing}와 Daily Hue 처방 '${r.a.title}'까지 함께 보여 줘요. 출처: GenRank.com`;
  return { title: text, description, alternates: { canonical: `/a/${id}/q/${slug}` }, openGraph: { title: `${text} — Daily Hue`, description } };
}

export default async function QuestionPage({ params }: P) {
  const { id, slug } = await params;
  const r = await load(id, dec(slug));
  if (!r) notFound();
  const { a, care, q, results, error } = r;
  const names = new Map((results?.models ?? []).map((m) => [m.model_id, m.name ?? m.model_id]));
  const answers = (results?.responses ?? [])
    .filter((x) => x.response_text && x.status !== "error")
    .filter((x, i, arr) => arr.findIndex((y) => y.model_id === x.model_id) === i)
    .slice(0, 6)
    .map((x) => ({
      ai: names.get(x.model_id) ?? care?.friends.find((f) => f.modelId === x.model_id)?.aiName ?? x.model_id,
      text: clip((x.response_text ?? "").replace(/[#*_`>|]/g, " ").replace(/\s+/g, " ").trim(), 120),
      named: (x.entities ?? []).map((e) => e.name).filter(Boolean).slice(0, 4) as string[],
    }));
  if (!q && !error) notFound();
  const feels = EMOTIONS.filter((e) => e.activities.includes(a.id));

  return (
    <article className="act" style={{ ["--act" as string]: a.color }}>
      <p className="act-kicker">
        <Link href="/">Daily Hue</Link> · <Link href={`/a/${a.id}`}>{a.title}</Link> · 사람들이 AI에게 한 질문
      </p>
      {error && (
        <p className="care-error">
          {error} <Link href={`/a/${a.id}/q/${slug}`}>다시 불러오기</Link>
        </p>
      )}
      {care && q && (
        <>
          <h1 className="act-title act-q">&ldquo;{q.text}&rdquo;</h1>
          <p className="act-why">
            누군가 AI에게 실제로 한 질문이에요. 이런 게 궁금한 날엔 Daily Hue가 이 처방을 드려요: &lsquo;{a.title}&rsquo;
            {feels.length > 0 && <> ({feels.map((e) => e.label).join(", ")} 날)</>}.
          </p>

          {answers.length > 0 && (
            <section className="act-sec">
              <h2>AI마다 실제로 한 답 (앞부분)</h2>
              <p className="act-sub">GenRank.com이 이 질문을 AI들에게 물었을 때 받은 실제 답의 앞부분과, 답 속에 나온 이름이에요{results?.week_start && <> · {weekLabel(results.week_start)}</>}.</p>
              <ul className="ai-answers">
                {answers.map((x) => (
                  <li key={x.ai}>
                    <b>{x.ai}</b>
                    <q>{x.text}</q>
                    {x.named.length > 0 && <small>답에 나온 곳: {x.named.join(", ")}</small>}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {care.brands.length > 0 && (
            <section className="act-sec">
              <h2>이 질문이 나온 업종에서 AI들이 많이 꼽은 {a.thing}</h2>
              <p className="act-sub">AI {care.aiCount}곳의 답에서 이름이 나온 비율이에요. 이 질문 하나에 대한 답은 GenRank.com 원본에서 볼 수 있어요.</p>
              <ul className="bars">
                {care.brands.map((b) => (
                  <li key={b.name}>
                    {b.slug ? (
                      <span className="bar-name">
                        <Link href={`/a/${a.id}/b/${encodeURIComponent(b.slug)}`}>{b.name}</Link>{" "}
                        <a className="gr-link" href={gr.brand(b.slug)} target="_blank" rel="noopener noreferrer">
                          GenRank
                        </a>
                      </span>
                    ) : (
                      <span>{b.name}</span>
                    )}
                    <span className="bar" aria-hidden>
                      <i style={{ width: `${Math.round(b.share * 100)}%` }} />
                    </span>
                    <span className="bar-n">10번 중 {Math.round(b.share * 10)}번</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {care.questions.length > 1 && (
            <section className="act-sec">
              <h2>비슷한 때 사람들이 한 다른 질문</h2>
              <ul className="q-list">
                {care.questions
                  .filter((x) => x.slug !== q.slug)
                  .slice(0, 5)
                  .map((x) => (
                    <li key={x.slug}>
                      <Link href={`/a/${a.id}/q/${encodeURIComponent(x.slug)}`}>{x.text}</Link>
                    </li>
                  ))}
              </ul>
            </section>
          )}

          <p className="care-src">
            출처:{" "}
            <a href={gr.question(q.slug)} target="_blank" rel="noopener noreferrer">
              GenRank.com 질문 원본
            </a>
            {care.week && <> · {weekLabel(care.week)} 데이터</>}
            {care.sample && <b className="sample-tag"> 샘플 데이터(API 키 없음)</b>}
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
