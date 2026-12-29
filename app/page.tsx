import Link from "next/link";
import { ACTIVITIES } from "@/lib/activities";
import { EMOTIONS } from "@/lib/emotions";
import Today from "./components/Today";
import { Suspense } from "react";
import WeeklyData, { WeeklyLoading } from "./components/WeeklyData";

// 첫 화면의 GenRank.com 데이터: 요청마다 그리되, API 응답은 사흘 캐시를 쓴다 (처방 카드와 같은 캐시).
// 빌드 때 부르지 않아 배포할 때마다 API를 쓰지 않고, 한때 실패해도 실패한 화면이 사흘 동안 남지 않는다
export const dynamic = "force-dynamic";

export default function Home() {
  return (
    <>
      <Today />

      <Suspense fallback={<WeeklyLoading />}>
        <WeeklyData />
      </Suspense>

      <section className="how" aria-labelledby="how-title">
        <h2 id="how-title">이렇게 써요</h2>
        <ol className="how-steps">
          <li>
            <b>오늘의 감정 고르기</b>
            <span>감정 8가지 중 하나를 고르고, 지금 필요한 것(쉬기·움직이기·해 보기·함께하기)과 한 줄 메모를 원하면 남겨요. 화면이 그 감정의 색과 움직임으로 바뀌어요.</span>
          </li>
          <li>
            <b>처방 세 가지 받기</b>
            <span>
              감정과 메모에 맞는 활동을 추천해요. 활동마다 AI 6곳이 실제로 많이 추천한 곳, 사람들이 AI에게 한 질문, AI가 참고한 글을 GenRank.com 데이터로
              붙여 드려요.
            </span>
          </li>
          <li>
            <b>해 보고 &lsquo;했어요&rsquo; 누르기</b>
            <span>한 만큼 활동의 색이 감정 색에 번져 오늘의 우표가 완성돼요. 우표 안에는 한 줄 메모와, 감정에 어울리는 장르에서 AI들이 꼽은 가수의 노래가 담겨요.</span>
          </li>
          <li>
            <b>친구에게 엽서로 보내기</b>
            <span>완성한 우표에 전하고 싶은 말을 적어 엽서 링크로 보내요. 받은 사람은 그날의 우표와 노래를 보고, 자기 우표를 만들어 답장할 수 있어요.</span>
          </li>
          <li>
            <b>한 달 돌아보기</b>
            <span>
              <Link href="/calendar">이번 달</Link>에서 우표들이 모인 이달의 팔레트와, 다음 날 기분이 나아졌던 활동을 보여 주고 다음 달 처방을 세워 드려요.
            </span>
          </li>
        </ol>
      </section>

      <section className="how" aria-labelledby="map-title">
        <h2 id="map-title">감정과 처방</h2>
        <p className="how-sub">감정마다 어울리는 활동이 정해져 있고, 활동마다 GenRank.com 업종 하나가 이어져 있어요.</p>
        <ul className="emo-map">
          {EMOTIONS.map((e) => (
            <li key={e.id} style={{ ["--emo" as string]: e.color }}>
              <b>{e.label}</b>
              <span>
                {e.activities
                  .filter((id) => id !== "counseling")
                  .slice(0, 4)
                  .map((id, i) => {
                    const a = ACTIVITIES.find((x) => x.id === id);
                    return a ? (
                      <span key={id}>
                        {i > 0 && " · "}
                        <Link href={`/a/${a.id}`}>{a.title}</Link>
                      </span>
                    ) : null;
                  })}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
