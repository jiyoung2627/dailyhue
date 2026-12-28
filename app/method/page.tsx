import type { Metadata } from "next";
import Link from "next/link";
import { ACTIVITIES } from "@/lib/activities";
import { EMOTIONS } from "@/lib/emotions";
import { gr } from "@/lib/format";
import { HELP_LINES } from "@/lib/safety";

export const metadata: Metadata = {
  title: "만든 방법",
  description: "감정마다 처방을 고르는 방법, GenRank.com 데이터를 쓰는 방법, 우표를 만드는 방법과 한계를 적었어요.",
  alternates: { canonical: "/method" },
};

export default function Method() {
  return (
    <article className="prose">
      <h1>만든 방법</h1>
      <p>
        Daily Hue는 공부·일·관계에 지쳐서 &ldquo;뭘 하면 기분이 나아질지&rdquo; 고를 힘조차 없는 날을 위해 만들었어요. 감정 하나만 누르면 오늘 할 일 세 가지를 정해 주고,
        다음 날 &ldquo;어제 처방, 해 보니 어땠어요?&rdquo;를 물어 나에게 잘 맞는 처방을 찾아 가요.
      </p>

      <h2>처방은 이렇게 골라요</h2>
      <ol>
        <li>감정 8가지마다 어울리는 활동 10개를 정해 두었어요(활동은 모두 41가지). 앞에 있을수록 먼저 처방하고, &lsquo;지금 필요한 것&rsquo;(쉬기·움직이기·해 보기·함께하기)을 고르면 그쪽 활동을 앞으로 당겨요.</li>
        <li>메모에 나온 낱말(예: 잠, 어깨, 커피)이 활동과 맞으면 그 활동을 앞으로 당겨요.</li>
        <li>최근 사흘 동안 한 활동은 조금 뒤로, &lsquo;다음 달 처방&rsquo;에 넣어 둔 활동은 조금 앞으로 보내요.</li>
        <li>마음 상담은 우울·불안이 &lsquo;많이&rsquo;일 때나 메모에 힘들다는 말이 있을 때만 처방해요.</li>
      </ol>

      <h2>GenRank.com 데이터는 이렇게 써요</h2>
      <p>
        활동마다 <a href="https://www.genrank.com/ko-kr" target="_blank" rel="noopener noreferrer">GenRank.com</a> 업종 하나가 이어져 있어요. GenRank.com은 업종마다
        AI 6곳에 실제 질문을 여러 번 묻고, 어떤 이름이 몇 번 언급됐는지 매주 측정해요. 처방 카드에는 그중 이런 값을 계산해 보여 줘요.
      </p>
      <ul>
        <li>
          <b>AI들이 입을 모아 추천한 곳 / AI마다 다르게 꼽은 곳</b>: AI마다 가장 많이 언급한 이름을 세어, 절반 이상의 AI가 같은 곳을 꼽으면 &lsquo;입을 모은 곳&rsquo;이에요.
          불안·지침·우울·화남·평온한 날엔 이런 곳을, 기쁨·설렘·심심한 날엔 AI마다 다르게 꼽은 곳을 처방해요.
        </li>
        <li>
          <b>사람들이 AI에게 실제로 한 질문</b>: 메모와 글자 묶음이 가장 많이 겹치는 질문을 골라요.
        </li>
        <li>
          <b>오늘 읽어 볼 글</b>: AI가 답할 때 참고한 글이에요.
        </li>
        <li>
          <b>이번 주 새로 떠오른 곳</b>: 지난주보다 순위가 오르거나 새로 들어온 이름이에요.
        </li>
        <li>
          <b>우표와 화면 움직임</b>: 처방 업종의 AI 의견이 엇갈릴수록 우표의 물감이 크게 흘러 다니고 화면이 크게 출렁여요.
        </li>
      </ul>
      <p>
        AI가 많이 언급했다는 것이지, 품질이나 효과, 매출의 순위가 아니에요. 데이터는 서버에서만 GenRank.com API로 받아 사흘 동안 캐시하고(순위는 주 1회 바뀌어요), 저장소에 쌓아 두거나 다시 배포하지 않아요.
      </p>

      <h2>표지는 이렇게 만들어요</h2>
      <p>
        바탕은 오늘 감정의 색이에요. 처방 3개 중 하나를 할 때마다 그 활동의 색이 섞여요. 하나도 안 하면 감정 색 100%, 세 개를 다 하면 감정 색 40%와 활동 색 60%가
        섞여요. 한 달이 지나면 날마다의 표지 색이 모여 &lsquo;이달의 팔레트&rsquo;가 돼요.
      </p>

      <h2>한 달 돌아보기</h2>
      <p>
        감정마다 기분 점수를 두고(기쁨·설렘 +2, 평온 +1, 심심함 0, 지침 −1, 불안·화남 −1.5, 우울 −2), 어떤 처방을 한 날보다 다음 날 점수가
        올랐으면 &lsquo;잘 맞았던 처방&rsquo;으로 세요. 다음 달 처방은 잘 맞았던 처방과, 가장 많았던 감정에 어울리는 처방으로 세워요. 기록이 적으면 우연일 수 있어요.
      </p>

      <h2>감정과 처방 전체</h2>
      <ul>
        {EMOTIONS.map((e) => (
          <li key={e.id}>
            <b>{e.label}</b>: {e.activities.map((id) => ACTIVITIES.find((a) => a.id === id)?.title).join(", ")}
          </li>
        ))}
      </ul>
      <h3>활동과 이어진 GenRank.com 업종</h3>
      <ul className="cols">
        {ACTIVITIES.map((a) => (
          <li key={a.id}>
            <Link href={`/a/${a.id}`}>{a.title}</Link> →{" "}
            <a href={gr.category(a.categoryKey)} target="_blank" rel="noopener noreferrer">
              {a.categoryName}
            </a>
          </li>
        ))}
      </ul>

      <h2>안전과 기록</h2>
      <p>
        메모에 스스로를 해치려는 말이 보이면 처방보다 먼저 도움받을 곳을 보여 줘요. 진단이 아니라 단순한 낱말 확인이라 놓치거나 잘못 알아챌 수 있어요.
      </p>
      <ul>
        {HELP_LINES.map((l) => (
          <li key={l.number}>
            {l.name} <a href={`tel:${l.number.replace(/-/g, "")}`}>{l.number}</a> ({l.note})
          </li>
        ))}
      </ul>
      <p>감정 기록과 메모는 이 기기의 브라우저(localStorage)에만 저장돼요. 서버로 보내지 않고, 다른 기기에서는 보이지 않아요.</p>
    </article>
  );
}
