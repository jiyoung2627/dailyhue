/**
 * 처방 활동: 활동마다 GenRank.com 업종 하나와 잇는다.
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
];

export const ACTIVITY: Record<string, Activity> = Object.fromEntries(ACTIVITIES.map((a) => [a.id, a]));
