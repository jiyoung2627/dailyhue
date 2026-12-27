/**
 * 처방 활동: 활동마다 GenRank.com 업종 하나와 잇는다. (모두 42가지, 활동마다 해 볼 방법 3가지)
 * color 는 '했어요'를 누르면 오늘의 표지에 섞이는 색이다.
 */

export type Activity = {
  id: string;
  /** 카드 제목 (할 일) */
  title: string;
  /** 왜 좋은지 한 줄 */
  why: string;
  color: string;
  /** 이어지는 GenRank.com 업종 */
  categoryKey: string;
  categoryName: string;
  /** AI 추천을 보여 줄 때의 말 ("AI들이 자주 추천하는 ___") */
  thing: string;
  /** 메모와 이어 줄 때 쓰는 낱말 */
  words: string[];
  /** 마음 상담처럼 조심스럽게 보여 줄 활동 */
  careful?: boolean;
};

export const ACTIVITIES: Activity[] = [
  { id: "tea", title: "따뜻한 차 한 잔", why: "따뜻한 잔을 손에 쥐면 몸이 먼저 풀려요", color: "#DEC5AF", categoryKey: "products-food-tea", categoryName: "차(티)", thing: "차 브랜드", words: ["차", "티", "따뜻", "마시", "카페인", "목"] },
  { id: "spa", title: "몸을 맡기는 마사지", why: "뭉친 몸이 풀리면 마음도 따라 가벼워져요", color: "#F1D9AD", categoryKey: "services-beauty-spa", categoryName: "스파 및 마사지", thing: "스파·마사지", words: ["어깨", "뭉", "마사지", "스파", "피곤", "몸"] },
  { id: "massage", title: "집에서 근육 풀기", why: "나가기 힘든 날엔 집에서 천천히 풀어요", color: "#E7D0BA", categoryKey: "products-health-massage", categoryName: "마사지 및 리커버리 기기", thing: "마사지 기기", words: ["근육", "목", "허리", "뻐근", "결림"] },
  { id: "meditation", title: "5분 명상", why: "숨에만 집중하는 5분이 생각을 멈춰 줘요", color: "#CADFF2", categoryKey: "software-health-meditation", categoryName: "명상 및 마음챙김 앱", thing: "명상 앱", words: ["명상", "숨", "생각", "불안", "걱정", "머리", "복잡"] },
  { id: "sleep", title: "오늘은 일찍 푹 자기", why: "잠이 모자라면 모든 감정이 더 크게 느껴져요", color: "#8790A5", categoryKey: "products-health-sleep", categoryName: "수면 용품", thing: "수면 용품", words: ["잠", "자", "졸", "밤", "새벽", "불면", "수면"] },
  { id: "climbing", title: "벽 타고 오르기", why: "한 칸씩 오르다 보면 다른 생각이 사라져요", color: "#EDAE9C", categoryKey: "services-fitness-climbing", categoryName: "실내 클라이밍", thing: "클라이밍장", words: ["클라이밍", "운동", "도전", "새로운"] },
  { id: "gym", title: "땀 흘리며 운동하기", why: "땀으로 열을 내보내면 화도 같이 빠져요", color: "#F7C899", categoryKey: "services-fitness-gyms", categoryName: "헬스장", thing: "헬스장", words: ["운동", "헬스", "땀", "스트레스", "열", "짜증"] },
  { id: "yoga", title: "몸 늘이는 요가", why: "몸을 천천히 늘이면 마음도 따라 펴져요", color: "#BAE2D9", categoryKey: "services-fitness-yoga", categoryName: "요가 및 필라테스 스튜디오", thing: "요가·필라테스 스튜디오", words: ["요가", "필라테스", "스트레칭", "굳", "자세"] },
  { id: "running", title: "가볍게 달리기", why: "숨이 찰 만큼 달리면 기분이 바뀌어요", color: "#BCDAAE", categoryKey: "products-sports-running", categoryName: "러닝화 및 러닝 장비", thing: "러닝화·러닝 장비", words: ["달리", "러닝", "뛰", "산책", "걷"] },
  { id: "camping", title: "자연 속에서 쉬기", why: "하늘과 나무를 보면 걱정이 작아 보여요", color: "#9CB891", categoryKey: "places-campsites", categoryName: "캠핑장 및 글램핑", thing: "캠핑장·글램핑", words: ["자연", "캠핑", "바람", "숲", "바다", "여행"] },
  { id: "flower", title: "나에게 꽃 한 송이", why: "작은 꽃 한 송이가 방의 공기를 바꿔요", color: "#F8C8D5", categoryKey: "services-events-florists", categoryName: "꽃집", thing: "꽃집", words: ["꽃", "선물", "기념", "축하", "생일"] },
  { id: "cafe", title: "좋아하는 카페에서 쉬기", why: "익숙한 자리에서 잠깐 멈춰 가요", color: "#CEB7A5", categoryKey: "places-cafes", categoryName: "카페 및 베이커리", thing: "카페", words: ["카페", "커피", "빵", "디저트", "친구", "수다"] },
  { id: "journal", title: "오늘 일 적어 보기", why: "머릿속 말을 종이에 꺼내면 가벼워져요", color: "#B9C0D1", categoryKey: "products-office-notebooks", categoryName: "노트 및 다이어리", thing: "노트·다이어리", words: ["일기", "적", "쓰", "정리", "생각", "말"] },
  { id: "music", title: "기분에 맞는 음악 듣기", why: "지금 마음과 닮은 노래가 위로가 돼요", color: "#A3BADC", categoryKey: "software-entertainment-musicstreaming", categoryName: "음악 스트리밍 앱", thing: "음악 앱", words: ["음악", "노래", "듣", "플레이리스트", "가사"] },
  { id: "webtoon", title: "웹툰·웹소설 몰아 보기", why: "다른 세계에 잠깐 다녀오면 기분이 바뀌어요", color: "#C1D9F7", categoryKey: "software-entertainment-webtoon", categoryName: "웹툰 및 웹소설 플랫폼", thing: "웹툰·웹소설 플랫폼", words: ["웹툰", "웹소설", "만화", "소설", "이야기"] },
  { id: "reading", title: "조용히 책 읽기", why: "천천히 읽는 시간이 마음을 고르게 해요", color: "#A3BAB0", categoryKey: "products-electronics-ereaders", categoryName: "전자책 리더기", thing: "전자책 리더기", words: ["책", "읽", "독서", "글"] },
  { id: "drawing", title: "아무거나 그려 보기", why: "잘 그리지 않아도 손을 움직이면 집중돼요", color: "#F7D991", categoryKey: "products-office-art", categoryName: "미술용품", thing: "미술용품", words: ["그림", "그리", "색칠", "만들"] },
  { id: "instrument", title: "악기 소리 내 보기", why: "내 손으로 낸 소리는 생각보다 신나요", color: "#F4B381", categoryKey: "products-music", categoryName: "악기", thing: "악기", words: ["악기", "기타", "피아노", "연주", "소리"] },
  { id: "boardgame", title: "보드게임 한 판", why: "같이 웃는 한 판이 하루를 바꿔요", color: "#99ADC0", categoryKey: "products-baby-boardgames", categoryName: "보드게임 및 퍼즐", thing: "보드게임·퍼즐", words: ["게임", "보드게임", "퍼즐", "친구", "가족"] },
  { id: "sweets", title: "달콤한 것 하나", why: "작은 단맛이 기분을 살짝 올려 줘요", color: "#C2A391", categoryKey: "products-food-chocolate", categoryName: "초콜릿 및 캔디", thing: "초콜릿·캔디", words: ["단", "초콜릿", "사탕", "간식", "당"] },
  { id: "icecream", title: "시원한 아이스크림", why: "차가운 한 입이 열을 식혀 줘요", color: "#F9DEE6", categoryKey: "products-food-frozen", categoryName: "아이스크림 및 빙과", thing: "아이스크림", words: ["아이스크림", "시원", "덥", "열"] },
  { id: "fragrance", title: "좋아하는 향 입기", why: "향 하나로 기분을 바꿀 수 있어요", color: "#DDD0E9", categoryKey: "products-beauty-fragrance", categoryName: "향수", thing: "향수", words: ["향", "향수", "냄새", "외출", "약속"] },
  { id: "travel", title: "작은 여행 계획 세우기", why: "갈 곳을 정하는 것만으로도 설레요", color: "#92D9EA", categoryKey: "services-travel-booking", categoryName: "여행사 및 예약 플랫폼", thing: "여행 예약 플랫폼", words: ["여행", "휴가", "주말", "떠나", "비행기"] },
  { id: "counseling", title: "마음 전문가와 이야기하기", why: "혼자 버거울 땐 이야기를 들어 줄 사람이 있어요", color: "#C3E1E2", categoryKey: "services-health-mental", categoryName: "정신건강의학과 및 심리상담", thing: "심리상담·정신건강의학과", words: ["상담", "병원", "힘들", "버거", "혼자", "우울", "불안"], careful: true },
  // ── 더한 처방 (GenRank 업종을 넓혀 몇 달을 써도 새롭게) ──
  { id: "podcast", title: "좋아하는 팟캐스트 한 편", why: "누군가의 목소리가 조용한 방을 채워 줘요", color: "#C9C2EE", categoryKey: "content-podcasts", categoryName: "팟캐스트", thing: "팟캐스트", words: ["팟캐스트", "라디오", "목소리", "듣", "출퇴근", "이야기"] },
  { id: "animation", title: "따뜻한 애니메이션 한 편", why: "그림으로 된 이야기가 마음을 말랑하게 해요", color: "#F6C9DC", categoryKey: "content-film-animated", categoryName: "애니메이션 영화", thing: "애니메이션 영화", words: ["애니", "만화영화", "영화", "지브리", "따뜻"] },
  { id: "documentary", title: "자연 다큐 한 편", why: "넓은 세상을 보면 내 고민이 조금 작아져요", color: "#B5D8C6", categoryKey: "content-film-documentaries", categoryName: "다큐멘터리", thing: "다큐멘터리", words: ["다큐", "자연", "동물", "바다", "지구"] },
  { id: "movie", title: "한국 영화 한 편", why: "두 시간 동안 다른 사람의 하루를 살아 봐요", color: "#D8C6F0", categoryKey: "content-film-korean", categoryName: "한국 영화", thing: "한국 영화", words: ["영화", "극장", "넷플릭스", "보고"] },
  { id: "cooking", title: "새 요리 하나 해 보기", why: "손을 움직여 만든 한 그릇이 하루를 채워요", color: "#F5D3A6", categoryKey: "content-recipes", categoryName: "레시피 및 요리 콘텐츠", thing: "레시피 채널", words: ["요리", "밥", "레시피", "배고", "먹", "집밥"] },
  { id: "youtube", title: "좋아하는 유튜브 채널 보기", why: "가벼운 웃음이 무거운 머리를 식혀 줘요", color: "#F4B9B9", categoryKey: "content-youtube", categoryName: "유튜브 채널", thing: "유튜브 채널", words: ["유튜브", "영상", "웃", "브이로그"] },
  { id: "manga", title: "만화책 몇 권 읽기", why: "칸칸이 넘기는 재미에 시간이 금방 가요", color: "#C6D4F2", categoryKey: "content-manga", categoryName: "만화 및 라이트노벨", thing: "만화", words: ["만화", "책", "라노벨", "재밌"] },
  { id: "museum", title: "전시 보러 가기", why: "조용한 전시장에서는 생각도 천천히 걸어요", color: "#D9CBB8", categoryKey: "places-cultural", categoryName: "박물관 및 문화 명소", thing: "박물관·전시 공간", words: ["전시", "박물관", "미술관", "그림", "구경"] },
  { id: "mountain", title: "가까운 산 오르기", why: "꼭대기에서 내려다보면 숨이 탁 트여요", color: "#A9CDA4", categoryKey: "places-travel-mountains", categoryName: "산 및 등산로", thing: "산·등산로", words: ["산", "등산", "숲", "걷", "바람"] },
  { id: "beach", title: "바다 보러 가기", why: "파도 소리가 복잡한 생각을 쓸어 가요", color: "#A8D6E8", categoryKey: "places-travel-beaches", categoryName: "해변", thing: "해변", words: ["바다", "해변", "파도", "여름", "모래"] },
  { id: "sightseeing", title: "가까운 명소 산책", why: "익숙한 도시도 여행자처럼 걸으면 새로워요", color: "#E9D7B0", categoryKey: "places-travel-attractions", categoryName: "관광 명소", thing: "관광 명소", words: ["구경", "명소", "산책", "나들이", "주말"] },
  { id: "fun", title: "노래방이나 오락실 가기", why: "실컷 소리 내고 웃으면 속이 시원해져요", color: "#F2B8D0", categoryKey: "places-entertainment", categoryName: "엔터테인먼트 시설", thing: "놀거리 시설", words: ["노래", "노래방", "오락실", "놀", "스트레스", "신나"] },
  { id: "sports", title: "볼링이나 탁구 한 게임", why: "공을 따라 움직이다 보면 잡생각이 사라져요", color: "#BFE0D2", categoryKey: "places-sports", categoryName: "스포츠 및 레크리에이션", thing: "스포츠·레저 시설", words: ["볼링", "탁구", "배드민턴", "운동", "게임"] },
  { id: "plant", title: "작은 식물 하나 들이기", why: "날마다 조금씩 자라는 걸 보면 힘이 나요", color: "#B6DDB0", categoryKey: "animals-plants", categoryName: "식물 및 가드닝", thing: "반려식물", words: ["식물", "화분", "초록", "키우", "정원"] },
  { id: "learn", title: "새로운 거 하나 배우기", why: "몰랐던 걸 알게 되면 하루가 달라 보여요", color: "#CFC4EA", categoryKey: "activities-learning", categoryName: "학습 및 스킬 개발", thing: "배울거리", words: ["배우", "공부", "취미", "새로", "강의", "자격증"] },
  { id: "social", title: "사람들과 가볍게 어울리기", why: "가벼운 수다 한 번이 하루의 무게를 나눠요", color: "#F6CDB8", categoryKey: "activities-social", categoryName: "사교 활동", thing: "모임·사교 활동", words: ["친구", "모임", "수다", "사람", "외로", "심심"] },
  { id: "cats", title: "귀여운 고양이 구경하기", why: "말랑한 발바닥 하나에 마음이 풀려요", color: "#EAD0C2", categoryKey: "animals-cats", categoryName: "고양이", thing: "고양이 품종", words: ["고양이", "냥", "귀여", "동물", "반려"] },
  { id: "webnovel", title: "웹소설 몇 화 읽기", why: "다음 화가 궁금한 마음이 하루를 설레게 해요", color: "#D5CCEF", categoryKey: "content-webnovels", categoryName: "웹소설", thing: "웹소설", words: ["웹소설", "소설", "로판", "판타지", "다음화"] },
];

export const ACTIVITY: Record<string, Activity> = Object.fromEntries(ACTIVITIES.map((a) => [a.id, a]));

/**
 * 같은 처방도 날마다 다른 방법으로: 활동마다 할 일을 여러 가지로 적어 두고, 날짜에 따라 하나를 고른다.
 * (업종과 AI 데이터는 같고, 오늘 해 볼 '방법'만 바뀐다) — 몇 달을 써도 처방이 새롭게 느껴지도록.
 */
export const WAYS: Record<string, [string, string][]> = {
  tea: [["처음 마셔 보는 차 한 잔", "낯선 향 하나가 오늘을 조금 새롭게 해요"], ["차를 들고 창밖 5분 보기", "잔이 식는 동안 생각도 천천히 가라앉아요"]],
  spa: [["뜨거운 물에 몸 담그기", "따뜻한 물이 하루 동안 쌓인 긴장을 녹여요"], ["얼굴 마사지 받아 보기", "얼굴이 풀리면 표정도 함께 풀려요"]],
  massage: [["어깨와 목 천천히 풀기", "가장 뭉친 곳부터 풀면 숨이 깊어져요"], ["자기 전 발 마사지", "발이 편해지면 잠도 한결 쉽게 와요"]],
  meditation: [["숨 열 번 세어 보기", "숫자를 세다 보면 머릿속이 조용해져요"], ["소리에만 귀 기울이기 5분", "들리는 소리를 따라가면 걱정이 멀어져요"]],
  sleep: [["오늘은 휴대폰 멀리 두고 자기", "화면을 끄면 잠이 더 깊어져요"], ["포근한 이불로 바꿔 보기", "몸이 편하면 마음도 빨리 쉬어요"]],
  climbing: [["새로운 코스 하나 도전", "끝까지 오른 한 번이 하루를 바꿔요"], ["친구와 함께 오르기", "서로 응원하면 더 높이 올라가요"]],
  gym: [["땀 날 때까지 20분 움직이기", "몸에 열을 내면 마음의 열은 빠져나가요"], ["음악 크게 틀고 운동하기", "신나는 박자가 무거운 기분을 밀어내요"]],
  yoga: [["자기 전 10분 스트레칭", "굳은 몸을 펴면 하루가 부드럽게 마무리돼요"], ["처음 보는 요가 동작 하나", "몸이 새로 움직이면 기분도 새로워져요"]],
  running: [["동네 한 바퀴 가볍게 뛰기", "익숙한 길도 뛰면 다르게 보여요"], ["노을 보며 천천히 걷기", "하늘 색이 바뀌는 걸 보면 마음이 느려져요"]],
  camping: [["가까운 공원에서 하늘 보기", "멀리 가지 않아도 하늘은 넓어요"], ["주말 캠핑 계획 세우기", "기다릴 일이 생기면 한 주가 가벼워져요"]],
  flower: [["좋아하는 색 꽃 고르기", "오늘 마음과 닮은 색이 방을 밝혀요"], ["고마운 사람에게 꽃 보내기", "마음을 건네면 내 마음도 따뜻해져요"]],
  cafe: [["처음 가 보는 카페 찾기", "새로운 자리에서는 생각도 새로 흘러요"], ["창가 자리에서 멍하니 있기", "아무것도 안 하는 시간이 나를 채워요"]],
  journal: [["오늘 좋았던 일 세 가지 적기", "작은 좋은 일을 세면 하루가 달라 보여요"], ["내일의 나에게 한 줄 편지", "미리 건네는 말이 내일을 든든하게 해요"]],
  music: [["오늘의 노래 한 곡 정하기", "하루를 한 곡으로 남기면 오래 기억돼요"], ["예전에 좋아하던 노래 다시 듣기", "익숙한 노래가 그때의 기분을 데려와요"]],
  webtoon: [["완결된 이야기 하나 정주행", "끝까지 본 이야기는 작은 성취가 돼요"], ["친구가 추천한 작품 펼쳐 보기", "누군가의 취향을 따라가면 이야기가 생겨요"]],
  reading: [["짧은 글 한 편 끝까지 읽기", "한 편을 다 읽으면 마음이 정돈돼요"], ["밑줄 긋고 싶은 문장 찾기", "마음에 닿는 한 줄이 오늘의 선물이 돼요"]],
  drawing: [["오늘 기분을 색으로만 그리기", "말로 못 한 마음이 색으로 나와요"], ["창밖 풍경 한 장 그리기", "천천히 보면 익숙한 것도 예뻐 보여요"]],
  instrument: [["좋아하는 노래 한 소절 연주", "손끝에서 나는 소리가 마음을 울려요"], ["아무렇게나 소리 내 보기", "틀려도 괜찮은 소리가 속을 시원하게 해요"]],
  boardgame: [["가족이나 친구와 한 판", "함께 웃는 시간이 마음을 덥혀요"], ["처음 해 보는 게임 배우기", "새로운 규칙을 익히는 재미가 있어요"]],
  sweets: [["좋아하는 디저트 하나 사기", "작은 달콤함이 하루를 토닥여요"], ["천천히 음미하며 먹기", "한 입씩 맛을 느끼면 마음이 쉬어요"]],
  icecream: [["새로운 맛 하나 골라 보기", "낯선 맛이 기분을 깨워 줘요"], ["산책하며 아이스크림 먹기", "걸으며 먹는 시원함이 머리를 맑게 해요"]],
  fragrance: [["오늘의 향 하나 정하기", "향을 고르는 순간 기분도 골라져요"], ["향초 켜고 쉬기", "은은한 향이 방을 쉬는 곳으로 바꿔요"]],
  travel: [["가 보고 싶은 곳 세 군데 적기", "떠날 곳을 떠올리기만 해도 설레요"], ["당일치기 여행 알아보기", "하루만 다녀와도 기분이 새로 고쳐져요"]],
  podcast: [["산책하며 팟캐스트 듣기", "걸으며 듣는 이야기는 머리에 더 잘 들어와요"], ["처음 듣는 주제 골라 보기", "모르던 이야기가 생각에 새 창을 내요"]],
  animation: [["어릴 때 보던 만화영화 다시 보기", "그때의 마음이 지금의 나를 토닥여요"], ["포근한 담요 덮고 애니 한 편", "따뜻한 화면이 하루의 끝을 감싸 줘요"]],
  documentary: [["바다 다큐 30분 보기", "깊고 푸른 화면이 마음을 가라앉혀요"], ["동물 다큐 한 편", "동물들의 하루를 보면 웃음이 나요"]],
  movie: [["보고 싶던 영화 하나 고르기", "미뤄 둔 즐거움을 오늘 꺼내요"], ["예전에 좋았던 영화 다시 보기", "아는 장면이 주는 편안함이 있어요"]],
  cooking: [["냉장고 속 재료로 한 그릇", "있는 걸로 만든 요리가 뿌듯함을 줘요"], ["좋아하는 사람에게 요리해 주기", "누군가 맛있게 먹는 모습이 큰 위로가 돼요"]],
  youtube: [["오늘의 웃긴 영상 하나", "실컷 웃고 나면 몸이 가벼워져요"], ["잔잔한 브이로그 보기", "남의 평범한 하루가 마음을 쉬게 해요"]],
  manga: [["완결된 만화 한 질 시작", "끝이 정해진 이야기는 편하게 즐길 수 있어요"], ["만화카페에서 한 시간", "푹신한 자리에서 읽는 만화는 최고의 휴식이에요"]],
  museum: [["가까운 미술관 한 바퀴", "그림 앞에 서면 마음도 잠시 멈춰요"], ["무료 전시 찾아가기", "가볍게 들른 전시가 하루를 특별하게 해요"]],
  mountain: [["동네 뒷산 천천히 오르기", "작은 산도 오르고 나면 뿌듯해요"], ["산책로 따라 숲길 걷기", "나무 사이를 걸으면 숨이 깊어져요"]],
  beach: [["바다 사진 찾아보며 여행 계획", "떠날 곳을 떠올리기만 해도 설레요"], ["바닷가 카페에서 멍하니", "파도를 보는 시간이 마음을 비워 줘요"]],
  sightseeing: [["우리 동네 숨은 명소 찾기", "익숙한 곳에서 새로운 걸 발견해요"], ["사진 찍으며 천천히 걷기", "예쁜 장면을 찾다 보면 기분이 밝아져요"]],
  fun: [["노래 세 곡 크게 부르기", "목청껏 부르면 쌓인 게 풀려요"], ["오락실에서 게임 한 판", "단순한 게임에 몰입하면 머리가 개운해져요"]],
  sports: [["친구와 볼링 한 게임", "함께 웃고 떠들면 스트레스가 날아가요"], ["탁구 랠리 열 번 이어 보기", "작은 목표를 이루는 재미가 있어요"]],
  plant: [["화분에 물 주며 잎 살피기", "작은 돌봄이 나에게도 돌아와요"], ["초록 식물 하나 고르러 가기", "초록색이 방과 마음을 밝혀요"]],
  learn: [["궁금했던 것 10분 찾아보기", "짧게 배워도 하루가 꽉 찬 느낌이에요"], ["취미 클래스 하나 알아보기", "새로운 시작을 상상하는 것만으로 설레요"]],
  social: [["오랜만에 친구에게 연락하기", "안부 한 줄이 서로의 하루를 밝혀요"], ["작은 모임에 가 보기", "새로운 사람들과의 대화가 생각을 넓혀요"]],
  cats: [["고양이 사진 실컷 보기", "귀여운 얼굴들이 미소를 데려와요"], ["고양이 카페 들르기", "느긋한 고양이를 보면 나도 느긋해져요"]],
  webnovel: [["새 웹소설 1화 시작하기", "첫 화를 여는 설렘이 기분을 바꿔요"], ["보던 웹소설 다음 화 읽기", "궁금했던 뒷이야기가 작은 즐거움이 돼요"]],
  counseling: [["믿는 사람에게 마음 털어놓기", "말로 꺼내면 마음의 짐이 나눠져요"], ["상담 받을 곳 알아 두기", "기댈 곳을 알아 두는 것만으로 든든해요"]],
};

/** 그날 해 볼 방법: 날짜와 활동에 따라 정해진다 (같은 날엔 언제 봐도 같고, 날이 바뀌면 달라진다) */
export function wayFor(id: string, day?: string | null): { title: string; why: string } {
  const a = ACTIVITY[id];
  if (!a) return { title: "", why: "" };
  const list: [string, string][] = [[a.title, a.why], ...(WAYS[id] ?? [])];
  if (!day) return { title: a.title, why: a.why };
  let h = 0;
  for (const ch of day + id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const [title, why] = list[h % list.length];
  return { title, why };
}

/** 지금 필요한 것: 고르면 그쪽 활동이 처방에 더 잘 나온다 */
export const NEEDS = [
  { id: "rest", label: "푹 쉬고 싶어요", acts: ["tea", "spa", "massage", "meditation", "sleep", "reading", "fragrance", "music", "sweets", "journal", "webtoon", "podcast", "animation", "documentary", "movie", "manga", "cats", "webnovel"] },
  { id: "move", label: "몸을 움직이고 싶어요", acts: ["climbing", "gym", "yoga", "running", "camping", "travel", "icecream", "mountain", "beach", "sightseeing", "sports"] },
  { id: "make", label: "뭔가 해 보고 싶어요", acts: ["drawing", "instrument", "journal", "flower", "travel", "reading", "cooking", "plant", "learn", "museum"] },
  { id: "together", label: "누군가와 함께하고 싶어요", acts: ["boardgame", "cafe", "flower", "camping", "travel", "counseling", "social", "fun", "sports", "cooking"] },
] as const;
export type NeedId = (typeof NEEDS)[number]["id"];
