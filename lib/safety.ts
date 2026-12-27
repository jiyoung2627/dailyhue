/**
 * 위험 신호: 메모에 스스로를 해치려는 말이 보이면 처방 대신 도움받을 곳을 먼저 보여 준다.
 * 진단이 아니라 안내를 위한 단순한 낱말 확인이다.
 */
const CRISIS = [
  /죽고\s*싶/,
  /죽어\s*버리/,
  /자살/,
  /자해/,
  /목숨을?\s*끊/,
  /사라지고\s*싶/,
  /살기\s*싫/,
  /살고\s*싶지\s*않/,
  /끝내고\s*싶/,
  /극단적\s*선택/,
  /그만\s*살/,
];

export const isCrisis = (text: string) => CRISIS.some((re) => re.test(text.replace(/\s+/g, " ")));

export const HELP_LINES = [
  { name: "자살예방 상담전화", number: "109", note: "24시간, 국번 없이" },
  { name: "정신건강 위기상담전화", number: "1577-0199", note: "24시간" },
  { name: "위급할 때", number: "119", note: "응급 상황" },
];
