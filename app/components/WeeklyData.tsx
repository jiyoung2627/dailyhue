import Link from "next/link";
import { gr, josa, weekLabel } from "@/lib/format";
import { weeklyInsights } from "@/lib/insights";
import { EmptyState, LoadingState, SlowState } from "./States";

/**
 * 첫 화면(서버에서 그림): GenRank.com 실제 응답으로 만든 '이번 주 발견'과 감정별 처방 미리 보기.
 * 모든 이름에 GenRank.com 원본 링크, 모든 줄에 측정 주를 붙인다. 데이터를 못 받으면 이유를 적고 감정 고르기로 이어 준다.
 */
export const WEEKLY_TIMEOUT_MS = 8000;

/** 불러오는 중 (서버가 데이터를 받는 동안 먼저 보내는 화면) */
export function WeeklyLoading() {
  return (
    <section className="weekly" aria-labelledby="weekly-title" aria-busy="true">
      <h2 id="weekly-title">AI 6곳의 답을 나란히 놓아야 보이는 이번 주 발견</h2>
      <LoadingState label="GenRank.com에서 AI 6곳의 이번 주 응답을 받아 오는 중이에요… 조금 오래 걸리면 위에서 감정을 먼저 골라도 돼요." />
    </section>
  );
}

const DAY: Record<string, string> = { joy: "기쁜 날", flutter: "설레는 날", calm: "평온한 날", bored: "심심한 날", tired: "지친 날", anxious: "불안한 날", sad: "우울한 날", angry: "화난 날" };

export default async function WeeklyData() {
  // 느린 응답: 8초 안에 못 받으면 기다리지 않고 '응답이 늦어요' 안내를 보여 준다 (기다리는 동안은 WeeklyLoading)
  const timeout = new Promise<"slow">((r) => setTimeout(() => r("slow"), WEEKLY_TIMEOUT_MS));
  const data = await Promise.race([weeklyInsights().catch(() => null), timeout]);

  if (data === "slow" || !data) {
    return (
      <section className="weekly" aria-labelledby="weekly-title">
        <h2 id="weekly-title">AI 6곳의 답을 나란히 놓아야 보이는 이번 주 발견</h2>
        {data === "slow" ? (
          <SlowState label="GenRank.com 응답이 늦어서 이번 주 데이터를 아직 못 받았어요. 잠시 뒤 새로 고치거나, 위에서 감정을 먼저 골라 보세요." />
        ) : (
          <EmptyState>지금은 GenRank.com 데이터를 불러오지 못했어요 (요청이 몰렸거나 하루 한도를 넘었을 수 있어요). 위에서 감정을 고르면 처방 카드에서 다시 불러와요.</EmptyState>
        )}
      </section>
    );
  }
  if (!data.rows.length) {
    return (
      <section className="weekly" aria-labelledby="weekly-title">
        <h2 id="weekly-title">AI 6곳의 답을 나란히 놓아야 보이는 이번 주 발견</h2>
        <EmptyState>이번 주에는 처방 업종의 AI 추천 데이터가 비어 있어요. 새 주가 측정되면 다시 채워져요.</EmptyState>
      </section>
    );
  }

  return (
    <section className="weekly" aria-labelledby="weekly-title">
      <h2 id="weekly-title">AI 6곳의 답을 나란히 놓아야 보이는 이번 주 발견</h2>
      <p className="weekly-sub">
        GenRank.com은 ChatGPT, Gemini, Claude, 네이버 등 AI 6곳에 매주 같은 질문을 여러 번 묻고 답을 세요. Daily Hue는 그 답을 처방 업종 {data.rows.length}개와 AI 6곳, 8주에 걸쳐
        서로 견줘서, 순위표 하나만 봐서는 알 수 없는 사실을 찾아요.
        {data.week && <> 측정: {weekLabel(data.week)}.</>}
        {data.sample && <b className="sample-tag"> 샘플 데이터(API 키 없음)</b>}
      </p>

      {data.facts.length > 0 && (
        <ol className="finds" aria-label="이번 주 발견">
          {data.facts.slice(0, 4).map((f) => (
            <li key={f.kind} style={{ ["--act" as string]: f.row.activity.color }}>
              <p className="find-text">{f.text}</p>
              <p className="find-detail">
                {f.slug ? (
                  <a href={gr.brand(f.slug)} target="_blank" rel="noopener noreferrer">
                    {f.name}
                  </a>
                ) : (
                  <b>{f.name}</b>
                )}
                : {f.detail}.
              </p>
              <p className="find-how">
                이걸 알려면: {f.how}. 근거:{" "}
                <a href={gr.category(f.row.activity.categoryKey)} target="_blank" rel="noopener noreferrer">
                  GenRank.com &lsquo;{f.row.activity.categoryName}&rsquo;
                </a>
                {f.row.week && <>, {weekLabel(f.row.week)}</>}. 이 발견이 들어간 처방:{" "}
                <Link href={`/a/${f.row.activity.id}`}>{f.row.activity.title}</Link>
              </p>
            </li>
          ))}
        </ol>
      )}

      {data.agreeScale.length > 1 && (
        <div className="agree-scale">
          <h3>같은 질문에 AI들이 얼마나 같은 1등을 꼽았나</h3>
          <p className="agree-sub">위일수록 AI들이 한목소리, 아래일수록 AI마다 답이 달라요. 불안하거나 지친 날엔 여러 AI가 입을 모은 곳을, 설레거나 심심한 날엔 일부러 AI 한두 곳만 꼽은 색다른 곳을 처방해요.</p>
          <ul>
            {data.agreeScale.map((g) => (
              <li key={g.row.activity.id} style={{ ["--emo" as string]: g.row.emotion.color }}>
                <span className="ag-name">
                  <a href={gr.category(g.row.activity.categoryKey)} target="_blank" rel="noopener noreferrer">
                    {g.row.activity.categoryName}
                  </a>
                </span>
                <span className="ag-dots" role="img" aria-label={`AI ${g.of}곳 중 ${g.same}곳이 같은 1등`}>
                  {Array.from({ length: g.of }, (_, k) => (
                    <i key={k} className={k < g.same ? "on" : ""} />
                  ))}
                </span>
                <span className="ag-top">
                  {g.of}곳 중 {g.same}곳이{" "}
                  {g.slug ? (
                    <a href={gr.brand(g.slug)} target="_blank" rel="noopener noreferrer">
                      {g.top}
                    </a>
                  ) : (
                    g.top
                  )}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <h3 className="rows-title">감정 우표를 고르면 이런 처방이 나와요</h3>
      {/* 감정 우표 → 처방: 감정마다 이번 주 데이터로 나오는 처방 하나와, AI들이 꼽은 곳 하나 */}
      <ul className="weekly-rows">
        {data.rows.map((r) => (
          <li key={r.emotion.id} style={{ ["--emo" as string]: r.emotion.color, ["--act" as string]: r.activity.color }}>
            <span className="wr-stamp" aria-hidden>
              <i />
            </span>
            <span className="wr-main">
              <span className="wr-emo">{DAY[r.emotion.id] ?? r.emotion.label}엔</span>
              <Link href={`/a/${r.activity.id}`} className="wr-act">
                {r.activity.title}
              </Link>
              <span className="wr-pick">
                {r.mode === "variety" ? "AI 한두 곳만 꼽은 색다른 곳" : r.picks * 2 >= r.aiCount ? "AI들이 입을 모은 곳" : "AI들이 가장 많이 꼽은 곳"}{" "}
                {r.pick.slug ? (
                  <a href={gr.brand(r.pick.slug)} target="_blank" rel="noopener noreferrer">
                    {r.pick.name}
                  </a>
                ) : (
                  <b>{r.pick.name}</b>
                )}
              </span>
              <small className="wr-src">
                {r.picks > 0 ? `AI ${r.aiCount}곳 중 ${r.picks}곳이 가장 많이 언급, ` : ""}10번 물으면 평균 {Math.max(1, Math.round(r.pick.share * 10))}번.{" "}
                <a href={gr.category(r.activity.categoryKey)} target="_blank" rel="noopener noreferrer">
                  GenRank.com &lsquo;{r.activity.categoryName}&rsquo;
                </a>
                {r.week && <>, {weekLabel(r.week)}</>}
              </small>
            </span>
          </li>
        ))}
      </ul>
      {data.theme && (
        <div className="theme" style={{ ["--act" as string]: data.theme.color }}>
          <span className="theme-stamp" aria-hidden>
            <span className="sp-paper">
              <span className="theme-win">
                <small>{Number(data.theme.month.slice(5))}월 주제 우표</small>
                <b>{data.theme.thing}</b>
              </span>
            </span>
          </span>
          <div className="theme-text">
            <h3>
              {Number(data.theme.month.slice(5))}월의 처방 주제: <Link href={`/a/${data.theme.activityId}`}>{data.theme.title}</Link>
            </h3>
            <p>
              지난 4주 동안 처방 업종 가운데 AI 추천이 가장 활발하게 바뀐 곳이에요.{" "}
              {data.theme.newcomers > 0 ? `상위 5곳 중 ${data.theme.newcomers}곳이 새로 들어오고, ` : "상위 5곳은 그대로였지만 "}순위가 {data.theme.moves}번 바뀌었어요
              {data.theme.mover && (
                <>
                  {" "}
                  (가장 크게 오른 곳:{" "}
                  {data.theme.mover.slug ? (
                    <a href={gr.brand(data.theme.mover.slug)} target="_blank" rel="noopener noreferrer">
                      {data.theme.mover.name}
                    </a>
                  ) : (
                    data.theme.mover.name
                  )}
                  , {data.theme.mover.from ? `${data.theme.mover.from}위` : "5위 밖"} → {data.theme.mover.to}위)
                </>
              )}
              . 그래서 이번 달엔 이 처방을 조금 더 자주 드리고, 한 번 해 보면 특별 우표 &lsquo;{Number(data.theme.month.slice(5))}월 주제 우표&rsquo;를 받아요. 우표 색은 그대로 그날의 감정이 정해요.
            </p>
            <small>
              근거:{" "}
              <a href={gr.category(data.theme.categoryKey)} target="_blank" rel="noopener noreferrer">
                GenRank.com &lsquo;{data.theme.categoryName}&rsquo; 주간 순위 흐름
              </a>
              {data.theme.weeks && (
                <>
                  {" "}
                  · {weekLabel(data.theme.weeks[0])} ~ {weekLabel(data.theme.weeks[1])}
                </>
              )}
              . 사람들이 많이 찾은 것이 아니라 AI 추천이 많이 바뀐 것이에요.
            </small>
          </div>
        </div>
      )}

      <p className="weekly-note">
        불안하거나 지친 날엔 AI들이 입을 모은 곳을, 설레거나 심심한 날엔 AI 한두 곳만 꼽은 색다른 곳을 처방해요. AI가 많이 언급한 곳일 뿐 품질이나 효과의 순위가 아니에요.
      </p>
    </section>
  );
}
