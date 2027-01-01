// 휴대폰 화면 점검: 실제 브라우저(Chromium)로 휴대폰 크기 화면을 열어 재고, 결과를 docs/mobile-check.md 에 적는다.
// 실행: npm run build && npm start 한 뒤  →  npm run check:mobile  (다른 주소: node scripts/mobile-check.mjs https://dailyhue.vercel.app)
// 기준: 첫 화면 안에 감정 우표 8개가 다 보이는가, 가로로 넘치는 곳이 없는가, 누르는 곳이 44px 이상인가, 본문 글자가 14px 이상인가
import { chromium } from "playwright";
import { writeFileSync } from "node:fs";

const BASE = process.argv[2] ?? "http://localhost:3000";
const SIZES = [
  { name: "작은 안드로이드", w: 360, h: 740 },
  { name: "아이폰 14/15", w: 390, h: 844 },
  { name: "아이폰 Pro Max", w: 430, h: 932 },
];

// 화면 안에 보이는 것만 잰다
const MEASURE = () => {
  const vis = (el) => {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && cs.visibility !== "hidden" && cs.display !== "none" && r.bottom > 0 && r.top < innerHeight;
  };
  const taps = [...document.querySelectorAll("main button, main .btn, main .emo, main input, main select")].filter(vis);
  const minTap = Math.min(...taps.map((el) => el.getBoundingClientRect().height));
  const texts = [...document.querySelectorAll("main p, main li, main button, main h1, main h2")].filter(vis);
  const minFont = Math.min(...texts.map((el) => parseFloat(getComputedStyle(el).fontSize)));
  return { overflow: document.documentElement.scrollWidth - innerWidth, minTap: Math.round(minTap), minFont, taps: taps.length };
};

const rows = [];
// 이미 깔린 크롬을 쓰려면 CHROME_PATH=/경로/chrome
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
for (const s of SIZES) {
  const page = await browser.newPage({ viewport: { width: s.w, height: s.h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  const stamps = await page.$$eval(".emotions-hello .emo", (els) => els.map((el) => el.getBoundingClientRect().bottom));
  const stampsIn = stamps.filter((b) => b <= s.h).length;
  const home = await page.evaluate(MEASURE);
  // 우표 하나를 누르면 그 감정이 골라진 채로 처방 받기 화면이 열리는가
  await page.locator(".emotions-hello .emo").nth(4).tap();
  await page.waitForTimeout(700);
  const picked = await page.locator('.emo[aria-checked="true"]').count();
  await page.goto(BASE + "/do/tea", { waitUntil: "networkidle" });
  const doScr = await page.evaluate(MEASURE);
  rows.push({ ...s, stampsIn, stampsAll: stamps.length, home, picked, doScr });
  await page.close();
}
await browser.close();

const ok = (c) => (c ? "통과" : "확인 필요");
const lines = [
  "# 휴대폰 화면 점검 결과",
  "",
  `\`scripts/mobile-check.mjs\` 가 실제 Chromium으로 휴대폰 크기 화면을 열어 잰 값이에요. 점검 주소: ${BASE}, 점검 시각: ${new Date().toISOString().slice(0, 16).replace("T", " ")} (UTC)`,
  "",
  "| 화면 크기 | 첫 화면 안에 보이는 감정 우표 | 가로 넘침 | 가장 작은 누르는 곳 | 가장 작은 글자 | 우표 누르면 감정이 골라짐 | 지금 해 보기 화면 가로 넘침 / 누르는 곳 |",
  "|---|---|---|---|---|---|---|",
  ...rows.map(
    (r) =>
      `| ${r.name} ${r.w}×${r.h} | ${r.stampsIn}/${r.stampsAll} (${ok(r.stampsIn === r.stampsAll)}) | ${r.home.overflow}px (${ok(r.home.overflow <= 0)}) | ${r.home.minTap}px (${ok(r.home.minTap >= 44)}) | ${r.home.minFont}px (${ok(r.home.minFont >= 14)}) | ${ok(r.picked === 1)} | ${r.doScr.overflow}px, ${r.doScr.minTap}px (${ok(r.doScr.overflow <= 0 && r.doScr.minTap >= 44)}) |`,
  ),
  "",
  "기준: 감정 우표 8개가 스크롤 없이 첫 화면에 다 보일 것, 가로로 넘치는 곳이 없을 것(0px), 누르는 곳은 높이 44px 이상(애플·구글 권장), 화면 안 글자는 14px 이상.",
  "",
];
writeFileSync(new URL("../docs/mobile-check.md", import.meta.url), lines.join("\n"));
console.log(lines.join("\n"));
