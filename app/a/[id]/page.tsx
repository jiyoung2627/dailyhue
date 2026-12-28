import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ACTIVITIES, ACTIVITY } from "@/lib/activities";
import { toCare } from "@/lib/care";
import { EMOTIONS } from "@/lib/emotions";
import { gr, josa, weekLabel } from "@/lib/format";
import { friendlyError, getCategoryData } from "@/lib/genrank";

export const revalidate = 259200; // 사흘 캐시 (순위는 주 1회 갱신)

type P = { params: Promise<{ id: string }> };

export function generateStaticParams() {
  return []; // 방문할 때 만들어서 API 한도를 아낀다
}

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const a = ACTIVITY[(await params).id];
  if (!a) return { title: "처방을 찾을 수 없어요" };
  const feels = EMOTIONS.filter((e) => e.activities.includes(a.id)).map((e) => e.label);
  const description = `${feels.join(", ")} 날의 처방 '${a.title}'. ${a.why}. AI들이 실제로 많이 추천한 ${a.thing}와 사람들이 AI에게 한 질문을 함께 보여 줘요. 출처: GenRank.com`;
  return { title: a.title, description, alternates: { canonical: `/a/${a.id}` }, openGraph: { title: `${a.title} — Daily Hue`, description } };
}

export default async function ActivityPage({ params }: P) {
  const a = ACTIVITY[(await params).id];
  if (!a) notFound();
  const feels = EMOTIONS.filter((e) => e.activities.includes(a.id));

  let care = null;
  let error = "";
  try {
    care = toCare(await getCategoryData(a.categoryKey));
  } catch (e) {
    error = friendlyError(e);
  }

  return (
    <article className="act" style={{ ["--act" as string]: a.color }}>
      <p className="act-kicker">
        <Link href="/">Daily Hue</Link> · 처방
      </p>
      <h1 className="act-title">
        <span className="care-dot" aria-hidden />
        {a.title}
      </h1>
      <p className="act-why">{a.why}</p>
      <p className="act-feels">
        이런 날 처방해요:{" "}
        {feels.map((e, i) => (
          <span key={e.id} className="act-feel" style={{ ["--emo" as string]: e.color }}>
            {i > 0 && " "}
            {e.label}
          </span>
        ))}
      </p>

      {error && (
        <p className="care-error">
          {error} <Link href={`/a/${a.id}`}>다시 불러오기</Link>
        </p>
      )}

      {care && (
        <>
          {care.brands.length > 0 && (
            <section className="act-sec">
              <h2>AI들이 많이 추천한 {a.thing}</h2>
              <p className="act-sub">
                AI {care.aiCount}곳에 같은 질문을 여러 번 했을 때 각 이름이 나온 비율의 평균이에요. AI가 많이 언급했다는 뜻이고, 품질이나 효과의 순위가 아니에요.
              </p>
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
              <p className="act-sub">
                {care.agreement >= 0.5
                  ? `AI ${care.aiCount}곳 중 ${Math.round(care.agreement * care.aiCount)}곳이 같은 곳을 가장 많이 꼽았어요. 불안하거나 지친 날엔 이렇게 AI들이 입을 모은 곳을 처방해요.`
                  : `AI ${care.aiCount}곳의 의견이 엇갈렸어요. 설레거나 심심한 날엔 AI마다 다르게 꼽은 곳을 처방해요.`}
              </p>
            </section>
          )}

          {care.friends.length > 0 && (
            <section className="act-sec">
              <h2>AI마다 가장 많이 꼽은 곳</h2>
              <ul className="friend-list">
                {care.friends.map((f) => (
                  <li key={f.modelId}>
                    <b>{f.aiName}</b>
                    <span>{f.pick ?? "기록 없음"}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {care.questions.length > 0 && (
            <section className="act-sec">
              <h2>사람들이 AI에게 실제로 한 질문</h2>
              <ul className="q-list">
                {care.questions.slice(0, 6).map((q) => (
                  <li key={q.slug}>
                    <Link href={`/a/${a.id}/q/${encodeURIComponent(q.slug)}`}>{q.text}</Link>{" "}
                    <a className="gr-link" href={gr.question(q.slug)} target="_blank" rel="noopener noreferrer">
                      GenRank
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {(care.reads.length > 0 || care.readDomains.length > 0) && (
            <section className="act-sec">
              <h2>AI가 답할 때 참고한 글</h2>
              {care.reads.length ? (
                <ul className="q-list">
                  {care.reads.map((r) => (
                    <li key={r.url}>
                      <a href={r.url} target="_blank" rel="noopener noreferrer">
                        {r.title}
                      </a>{" "}
                      <small>{r.domain}</small>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="act-sub">자주 참고한 곳: {care.readDomains.join(", ")}</p>
              )}
            </section>
          )}

          {care.rising.length > 0 && (
            <section className="act-sec">
              <h2>이번 주 새로 떠오른 곳</h2>
              <ul className="q-list">
                {care.rising.map((r) => (
                  <li key={r.slug}>
                    <a href={gr.brand(r.slug)} target="_blank" rel="noopener noreferrer">
                      {r.name}
                    </a>{" "}
                    <small>{r.previous === null ? "새로 들어옴" : `AI 언급 ${r.previous}위 → ${r.rank}위`}</small>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <p className="care-src">
            출처:{" "}
            <a href={gr.category(a.categoryKey)} target="_blank" rel="noopener noreferrer">
              GenRank.com &lsquo;{a.categoryName}&rsquo;
            </a>
            {care.week && <> · {weekLabel(care.week)} 데이터</>}
            {care.sample && <b className="sample-tag"> 샘플 데이터(API 키 없음)</b>}
          </p>
        </>
      )}

      <section className="act-sec">
        <h2>다른 처방</h2>
        <ul className="other">
          {ACTIVITIES.filter((x) => x.id !== a.id && !x.careful).map((x) => (
            <li key={x.id} style={{ ["--act" as string]: x.color }}>
              <Link href={`/a/${x.id}`}>{x.title}</Link>
            </li>
          ))}
        </ul>
        <p>
          <Link href="/" className="btn btn-main">
            {josa("오늘의 감정", "으로/로")} 처방 받기
          </Link>
        </p>
      </section>
    </article>
  );
}
