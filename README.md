# Daily Hue

**오늘의 마음에 맞는 처방, 하루의 색(hue)이 모여 이달의 팔레트가 돼요.**

- 사이트: https://dailyhue.vercel.app

**오늘의 감정을 고르면 AI들이 실제로 추천한 곳으로 처방 세 가지를 드려요. '했어요'를 누를 때마다 그 색이 우표에 물감처럼 번져 '오늘의 우표'가 되고, 우표가 모여 '이달의 팔레트'와 다음 달 처방이 돼요.**

출처: [GenRank.com](https://www.genrank.com/ko-kr) · 데이터: GenRank.com API v2

## 한눈에 확인하기 (심사 기준별 근거와 코드 위치)

**독창성**
- 감정이 색이 되고, 처방을 한 만큼 활동 색이 수채 물감처럼 번져 날마다 한 장의 우표가 돼요. 우표는 이달의 우표첩·달력에 그대로 붙고, 한 달이면 '이달의 팔레트'가 돼요 (`lib/cover.ts`, `lib/draw.ts`, `app/components/MiniStamp.tsx`, `app/components/MonthCanvas.tsx`).
- 처방 42가지 × 해 볼 방법 3가지 = 126가지가 날짜와 '지금 필요한 것'(쉬기·움직이기·해 보기·함께하기)에 따라 바뀌어, 몇 달을 써도 새로워요 (`lib/activities.ts`의 `wayFor`, `NEEDS`).
- AI 추천 데이터가 표지와 화면의 움직임을 정해요. AI 의견이 엇갈릴수록 표지 물감이 크게 흘러 다니고 화면이 크게 출렁여요.

**데이터의 새 쓰임: 같은 GenRank.com 데이터를 감정에 따라 다르게 읽어요** (`lib/care.ts`)
- 불안·지침·우울·화남·평온한 날 → AI들이 입을 모아 꼽은 곳 (절반 이상의 AI가 가장 많이 언급)
- 기쁨·설렘·심심한 날 → AI마다 다르게 꼽은 곳
- 사람들이 AI에게 실제로 한 질문 → 처방 자세히 페이지 (`app/a/[id]/page.tsx`)
- AI가 답할 때 참고한 글 → '쉬어 가며 읽어 볼 글'
- 지난주보다 오르거나 새로 들어온 이름 → '이번 주 새로 떠오른 곳'
- AI 6곳 각각의 선택 → '오늘의 AI 친구'

**사용자와 문제, 다시 올 이유**
- 하루를 마무리하며 기분을 돌보고 싶은 사람. 감정 하나 고르면 바로 할 일 세 가지가 생겨요.
- 기록은 날마다 달력에 쌓이고, 한 달 돌아보기에서 "한 다음 날 기분이 나아졌던 처방"을 찾아 다음 달 처방에 넣어요 (`lib/month.ts`).

**다음 행동**: 처방 카드의 '했어요' → 다음 처방으로 자동 이동, 우표에 색이 번짐 → 다 하면 '오늘의 우표' 화면(저장·공유, 다음 우표까지 남은 시간, 이달의 우표첩) → 이번 달 돌아보기 → 다음 달 처방에 넣기.

**GenRank.com 연결**: 처방 카드마다 업종 원본, 브랜드(`/ko-kr/e/…`), 질문(`/ko-kr/q/…`) 링크와 측정 주를 적어요. 처방마다 상세 페이지(`/a/{활동}`)가 있어요.

**안정성**
| 상황 | 화면 안내 | 코드 |
|---|---|---|
| AI 추천 불러오는 중 | 뼈대 화면 + "AI 추천을 불러오는 중…" | `CareCard.tsx` |
| 4초 넘게 걸림 | "조금 오래 걸리고 있어요…" | `useCare.ts` |
| 15초 초과·오류·한도 초과 | 이유 + '다시 시도' | `useCare.ts`, `lib/genrank.ts`의 `friendlyError` |
| 데이터 없음 | "이 업종은 아직 AI 추천 데이터가 없어요." | `app/api/care/[key]/route.ts` |
| 기록 없음 | 달력에서 '예시 기록으로 한 달 채워 보기' | `lib/demo.ts` |
| 메모에 위험한 말 | 처방보다 먼저 109·1577-0199·119 안내 | `lib/safety.ts`, `HelpPanel.tsx` |

- API 키는 서버 환경변수에만 있어요 (`lib/genrank.ts`는 `server-only`). 브라우저로는 가공한 값만 가요.
- 처방 카드가 열릴 때 그 업종만 부르고 서버·CDN에서 사흘 캐시해요(GenRank 순위는 주 1회 갱신). GenRank.com 데이터를 저장소에 쌓거나 다시 배포하지 않아요.
- 자동 테스트: `npm test`

**검색 노출**: 처음 화면·처방 페이지·만든 방법을 서버에서 그려요. 처방마다 주소·제목·설명·공유 그림(og:image)이 따로 있고 `sitemap.xml`, `robots.txt`가 있어요.

## 실행 방법

```bash
npm install
cp .env.example .env.local   # GENRANK_API_KEY= 뒤에 본인 키 (Git에 올라가지 않음)
npm run dev                  # http://localhost:3000
npm test
```

키가 없으면 지어낸 샘플 데이터로 동작하고 화면에 '샘플 데이터'라고 표시돼요.

## 사용한 GenRank.com API (v2, language=ko)

| 엔드포인트 | 쓰는 곳 |
|---|---|
| `GET /categories/{key}/matrix` | AI별 언급 횟수 → 입을 모은 곳 / 다르게 꼽은 곳, AI 친구, 움직임 세기 |
| `GET /categories/{key}/rankings` | 측정 주, 이번 주 새로 떠오른 곳 |
| `GET /categories/{key}/questions` | 사람들이 AI에게 실제로 한 질문 (처방 자세히 보기 페이지) |
| `GET /categories/{key}/citations` | AI가 참고한 글 (쉬어 가며 읽어 볼 글) |

## 처방을 오래 써도 새롭게

처방 활동 24가지마다 해 볼 방법을 3가지씩 적어 두고(모두 72가지), 날짜에 따라 하나를 골라 보여 줘요. 최근 사흘 동안 한 활동은 덜 나오고, '지금은 어떤 게 필요해요?'(푹 쉬기 / 몸 움직이기 / 뭔가 해 보기 / 함께하기)를 고르면 그쪽 활동이 더 잘 나와요.

## 사용한 도구와 출처

- 데이터: GenRank.com API (출처: GenRank.com)
- 프레임워크: Next.js, React (MIT)
- 글꼴: Pretendard, 로고는 Pacifico, 우표 속 이름은 Comfortaa (모두 SIL Open Font License)
- AI 도구: 기획 정리, 코드 작성, 화면 디자인에 Claude(Anthropic)를 사용했어요.

## 고지

Daily Hue는 의료 서비스가 아니에요. AI가 많이 언급한 곳일 뿐, 품질·효과·매출의 순위가 아니에요. GenRank.com은 이 서비스나 특정 브랜드를 보증하지 않아요.
