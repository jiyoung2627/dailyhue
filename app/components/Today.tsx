"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ACTIVITY, NEEDS } from "@/lib/activities";
import { coverSpec } from "@/lib/cover";
import { addDays, readDiary, today, writeDay, type DayRecord } from "@/lib/diary";
import { EMOTION, EMOTIONS, type EmotionId } from "@/lib/emotions";
import { dayLabel, gr, josa, weekLabel } from "@/lib/format";
import { prescribe } from "@/lib/prescribe";
import { MUSIC, pickArtist } from "@/lib/music";
import { computeBadges, markSeen, unseenBadges, type Badge } from "@/lib/badges";
import { decodePostcard, readReply, saveReply, type ReplyTo } from "@/lib/postcard";
import { isCrisis } from "@/lib/safety";
import type { Care } from "@/lib/types";
import Backdrop from "./Backdrop";
import CareCard from "./CareCard";
import CoverCanvas from "./CoverCanvas";
import HelpPanel from "./HelpPanel";
import MiniStamp from "./MiniStamp";
import SendPostcard from "./SendPostcard";
import SpecialStamps from "./SpecialStamps";
import BadgeCeremony from "./BadgeCeremony";
import Toast from "./Toast";
import Orb from "./Orb";
import { loadCare } from "./useCare";
import { useDiary } from "./useDiary";
import { useFeatures } from "./useFeatures";

const NEUTRAL = { soft: "#F6F3EC", color: "#FFFCF2", ink: "#2A2C35" }; // 감정을 고르기 전: 노란 기가 아주 조금 도는 흰색

function readLocal(key: string) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}
function writeLocal(key: string, v: string) {
  try {
    window.localStorage.setItem(key, v);
  } catch {}
}

export default function Today() {
  const { diary } = useDiary();
  const f = useFeatures();
  const [day, setDay] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [emotion, setEmotion] = useState<EmotionId | null>(null);
  const [intensity, setIntensity] = useState(2);
  const [need, setNeed] = useState<string | null>(null);
  const [memo, setMemo] = useState("");
  const [crisisOk, setCrisisOk] = useState(false);
  const [cares, setCares] = useState<Record<string, Care>>({});
  const [friend, setFriend] = useState<string | null>(null);
  // 처음 들어오면 인사 화면부터 (동그라미 + 인사 → 감정 고르기 → 처방)
  const [hello, setHello] = useState(true);
  const [greet, setGreet] = useState("반가워요");
  const [finale, setFinale] = useState(false); // 처방을 다 하면: 우표를 가운데에 모아 보는 화면
  const [toast, setToast] = useState(false);
  const prevAll = useRef<boolean | null>(null);
  const [left, setLeft] = useState(""); // 다음 우표가 열리기까지 남은 시간
  useEffect(() => {
    const tick = () => {
      const now = Date.now() + 9 * 3600_000; // 한국 시간
      const ms = 86400_000 - (now % 86400_000);
      const h = Math.floor(ms / 3600_000);
      const m = Math.floor((ms % 3600_000) / 60_000);
      setLeft(h > 0 ? `${h}시간 ${m}분` : `${m}분`);
    };
    tick();
    const id = window.setInterval(tick, 30_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    setDay(today());
    setFriend(readLocal("dailyhue:friend"));
    const h = new Date().getHours();
    setGreet(h < 5 ? "늦은 밤이네요" : h < 11 ? "좋은 아침이에요" : h < 17 ? "좋은 오후예요" : h < 21 ? "편안한 저녁이에요" : "오늘도 수고했어요");
  }, []);

  const rec: DayRecord | undefined = day ? diary[day] : undefined;
  const picking = !rec || editing; // 서버 화면에서도 감정 고르기가 보이게 (기록이 있으면 불러온 뒤 처방으로 바뀜)
  const current: EmotionId | null = picking ? emotion : (rec?.emotion ?? null);
  const e = current ? EMOTION[current] : null;

  // 감정이 바뀌면 화면 색이 바뀐다
  useEffect(() => {
    const t = e ?? NEUTRAL;
    const r = document.documentElement.style;
    r.setProperty("--bg", t.soft);
    r.setProperty("--accent", t.color);
    r.setProperty("--ink-mood", t.ink);
  }, [e]);

  const onData = useCallback((id: string, care: Care) => setCares((c) => (c[id] === care ? c : { ...c, [id]: care })), []);

  const crisis = isCrisis(picking ? memo : (rec?.memo ?? ""));

  // 이달의 처방 주제 (GenRank 4주 흐름으로 고른 업종). 우표 색은 바꾸지 않고, 처방에만 조금 더 자주 넣는다
  const [monthTheme, setMonthTheme] = useState<{ label: string; color: string; activityId: string; month: string } | null>(null);
  useEffect(() => {
    let live = true;
    fetch("/api/theme", { signal: AbortSignal.timeout(10000) })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { theme?: { month: string; title: string; color: string; activityId: string } | null } | null) => {
        const t = j?.theme;
        if (live && t) setMonthTheme({ label: `${Number(t.month.slice(5))}월 처방 주제: ${t.title}`, color: t.color, activityId: t.activityId, month: t.month });
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);

  function submit() {
    if (!emotion || !day) return;
    // 최근 사흘 한 처방은 덜 (예시로 채운 기록은 빼고)
    const recent = [1, 2, 3].flatMap((n) => (diary[addDays(day, -n)]?.demo ? [] : (diary[addDays(day, -n)]?.done ?? [])));
    const month = day.slice(0, 7);
    let boost: string[] = [];
    try {
      boost = JSON.parse(readLocal(`dailyhue:plan:${month}`) ?? "[]");
    } catch {}
    // 이번 달 주제 처방은 그달에 조금 더 자주
    const theme = monthTheme && monthTheme.month === month ? monthTheme : null;
    const planned = boost;
    if (theme) boost = [...boost, theme.activityId];
    const want = need ? [...(NEEDS.find((n) => n.id === need)?.acts ?? [])] : [];
    const ps = prescribe({ emotion, intensity, memo, recent, boost, want, together: need === "together" });
    const keepDone = rec && rec.emotion === emotion ? rec.done.filter((id) => ps.some((p) => p.id === id)) : [];
    writeDay(day, {
      emotion,
      intensity,
      need: need ?? undefined,
      memo: memo.trim(),
      picks: ps.map((p) => p.id),
      done: keepDone,
      reasons: Object.fromEntries(ps.map((p) => [p.id, theme && p.id === theme.activityId && p.reason === "plan" && !planned.includes(p.id) ? "theme" : p.reason])),
      patterns: rec?.patterns,
      agreement: rec?.agreement,
      names: rec?.names,
      theme: rec?.theme ?? (theme ? { label: theme.label, color: theme.color, activityId: theme.activityId } : null),
      at: Date.now(),
    });
    setEditing(false);
    setCrisisOk(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function toggle(id: string) {
    if (!rec || !day) return;
    const on = !rec.done.includes(id);
    const care = cares[id];
    const next: DayRecord = { ...rec, done: on ? [...rec.done, id] : rec.done.filter((x) => x !== id), at: Date.now() };
    if (on && care) {
      next.patterns = { ...rec.patterns, [id]: care.brands.map((b) => Number(b.share.toFixed(3))) };
      next.agreement = { ...rec.agreement, [id]: Number(care.agreement.toFixed(3)) };
      next.names = { ...rec.names, [id]: care.brands.slice(0, 3).map((b) => b.name) };
      next.week = care.week;
    }
    writeDay(day, next);

    // 했어요를 누르면 아직 안 한 다음 처방으로 화면이 부드럽게 옮겨 가고, 그 카드의 '했어요'에 포커스
    if (on) {
      const order = rec.picks;
      const at = order.indexOf(id);
      const nextId = [...order.slice(at + 1), ...order.slice(0, at)].find((x) => !next.done.includes(x));
      if (nextId) {
        window.setTimeout(() => {
          const card = document.querySelector<HTMLElement>(`[data-care="${nextId}"]`);
          if (!card) return;
          const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          window.scrollTo({ top: card.getBoundingClientRect().top + window.scrollY - 28, behavior: reduce ? "auto" : "smooth" });
          card.querySelector<HTMLButtonElement>(".done-btn")?.focus({ preventScroll: true });
          card.classList.remove("is-next");
          void card.offsetWidth;
          card.classList.add("is-next");
        }, 450);
      }
    }
  }

  function startEdit() {
    if (rec) {
      setEmotion(rec.emotion);
      setIntensity(rec.intensity);
      setNeed(rec.need ?? null);
      setMemo(rec.memo);
    }
    setEditing(true);
  }

  // 표지
  const picks = !picking && rec ? rec.picks : [];
  const done = !picking && rec ? rec.done : [];
  const spec = useMemo(
    () =>
      current
        ? coverSpec(current, picks.length ? picks : ["_"], done, { patterns: rec?.patterns, agreement: rec?.agreement })
        : coverSpec("calm", ["_"], []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [current, picks.join(), done.join(), rec?.patterns, rec?.agreement],
  );
  const neutralSpec = useMemo(() => ({ ...spec, stops: [{ color: NEUTRAL.color, share: 1, label: "" }] }), [spec]);
  const label = day ? dayLabel(day) : { date: "", weekday: "", long: "" };
  // 다음 날 한 번만 묻기: 어제 '했어요'를 누른 처방이 있고 아직 답하지 않았으면
  const yDay = day ? addDays(day, -1) : null;
  const yRec = yDay ? diary[yDay] : undefined;
  const [feltDone, setFeltDone] = useState(false);
  const askY = !!yRec && !yRec.demo && yRec.done.length > 0 && (yRec.felt === undefined || feltDone);
  function answerFelt(v: 1 | 0 | -1) {
    if (!yDay) return;
    const cur = readDiary()[yDay];
    if (!cur) return;
    writeDay(yDay, { ...cur, felt: v });
    setFeltDone(true);
  }

  // 특별 우표: 기록이 바뀔 때마다 다시 계산하고, 새로 받은 것만 한 번 알려 준다
  const badges = useMemo(() => (day ? computeBadges(diary, day.slice(0, 7), monthTheme) : []), [diary, day, monthTheme]);
  const [newBadges, setNewBadges] = useState<Badge[]>([]);
  useEffect(() => {
    const fresh = unseenBadges(badges);
    if (!fresh.length) return;
    markSeen(fresh);
    setNewBadges(fresh);
  }, [badges]);
  const closeBadge = useCallback(() => setNewBadges([]), []);
  // '엽서에 붙여 보내기': 받는 장면을 닫고 엽서 보내기 칸을 열어 준다
  const sendWithBadge = useCallback(() => {
    setNewBadges([]);
    window.setTimeout(() => {
      const box = document.querySelector(".send-card");
      box?.scrollIntoView({ behavior: "smooth", block: "center" });
      (box?.querySelector(".send-open") as HTMLButtonElement | null)?.click();
    }, 120);
  }, []);
  const earnedSpecials = badges.filter((b) => b.earned && !b.demo);

  // 받은 엽서에서 '답장하기'로 들어왔으면 기억해 두고, 주소는 깨끗하게
  const [replyTo, setReplyTo] = useState<ReplyTo | null>(null);
  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("reply");
    if (code) {
      const card = decodePostcard(code);
      if (card) saveReply(card);
      window.history.replaceState(null, "", window.location.pathname);
    }
    setReplyTo(readReply());
  }, []);

  // 오늘의 음악 노래 제목 (Apple Music 검색). 못 받아도 가수는 보여 준다
  async function loadSong(artist: string, d: string): Promise<{ title: string; url: string } | null> {
    try {
      const r = await fetch(`/api/song?artist=${encodeURIComponent(artist)}&day=${d}`, { signal: AbortSignal.timeout(8000) });
      if (!r.ok) return null;
      const j = (await r.json()) as { title?: string; url?: string };
      return j.title && j.url ? { title: j.title, url: j.url } : null;
    } catch {
      return null;
    }
  }

  // 오늘의 음악: 처방을 받은 날, 감정에 어울리는 장르에서 AI들이 많이 꼽은 가수를 한 번 골라 기록에 남긴다
  const musicKey = rec && !rec.music ? MUSIC[rec.emotion]?.key : undefined;
  useEffect(() => {
    if (!musicKey || !day || !rec) return;
    let live = true;
    const m = MUSIC[rec.emotion];
    loadCare(musicKey)
      .then(async (c) => {
        const artist = pickArtist(c.brands.map((x) => x.name), day);
        if (!live || !artist) return;
        const slug = c.brands.find((x) => x.name === artist)?.slug ?? null;
        const song = await loadSong(artist, day);
        if (!live) return;
        const cur = readDiary()[day];
        if (cur && !cur.music) writeDay(day, { ...cur, music: { genre: m.genre, artist, slug, week: c.week, song } });
      })
      .catch(() => {});
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [musicKey, day]);

  // 노래 제목이 생기기 전에 받은 기록: 가수는 그대로 두고 노래만 채운다
  const songFor = rec?.music && rec.music.song === undefined ? rec.music.artist : undefined;
  useEffect(() => {
    if (!songFor || !day) return;
    let live = true;
    loadSong(songFor, day).then((song) => {
      const cur = readDiary()[day];
      if (live && cur?.music && cur.music.song === undefined) writeDay(day, { ...cur, music: { ...cur.music, song } });
    });
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [songFor, day]);

  const musicNote = !picking && rec?.music ? (
    <p className="music-note">
      {rec.music.song && (
        <>
          <a className="music-play" href={rec.music.song.url} target="_blank" rel="noopener noreferrer">
            ♪ Apple Music에서 &lsquo;{rec.music.song.title}&rsquo; 듣기
          </a>
          <br />
        </>
      )}
      가수는 {MUSIC[rec.emotion]?.genre ?? rec.music.genre} 장르에서 AI들이 많이 꼽은 사람이에요 ·{" "}
      {rec.music.slug ? (
        <a href={gr.brand(rec.music.slug)} target="_blank" rel="noopener noreferrer">
          GenRank.com &lsquo;{rec.music.artist}&rsquo;
        </a>
      ) : (
        <>GenRank.com</>
      )}
      {rec.music.week && <> · {weekLabel(rec.music.week)} 데이터</>}
      {rec.music.song && <> · 노래 정보: Apple Music</>}
    </p>
  ) : null;

  const text = useMemo(
    () => ({
      kicker: "오늘의 우표",
      date: label.date,
      weekday: label.weekday,
      emotion: e ? e.label : "오늘은 어떤 마음?",
      line:
        picking || !rec
          ? ""
          : rec.done.length === rec.picks.length && rec.picks.length > 0
            ? "오늘의 우표가 완성됐어요"
            : rec.done.length
              ? `처방 ${rec.picks.length}개 중 ${rec.done.length}개를 했어요`
              : "처방을 하나씩 하면 색이 번져요",
      foot: "데이터 출처: GenRank.com",
      memo: picking ? undefined : rec?.memo?.trim() || undefined,
      music: picking || !rec?.music ? null : { genre: rec.music.genre, artist: rec.music.artist, song: rec.music.song?.title },
    }),
    [label.date, label.weekday, e, picking, rec],
  );

  // 처방을 다 했는지: 막 다 한 순간에는 알림을 띄우고, 처음 들어왔을 때 이미 다 했으면 바로 우표를 보여 준다
  const allDone = !picking && !!rec && rec.picks.length > 0 && rec.done.length === rec.picks.length;
  useEffect(() => {
    if (prevAll.current === null) {
      prevAll.current = allDone;
      if (allDone) setFinale(true);
      return;
    }
    if (allDone && !prevAll.current) setToast(true);
    if (!allDone) {
      setFinale(false);
      setToast(false);
    }
    prevAll.current = allDone;
  }, [allDone]);
  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(false), 9000);
    return () => clearTimeout(id);
  }, [toast]);
  function openFinale() {
    setToast(false);
    setFinale(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // 움직임 세기: 오늘 처방 업종들의 AI 의견이 엇갈린 정도
  const agrees = picks.map((id) => cares[id]?.agreement).filter((x): x is number => typeof x === "number");
  const wave = f.dataMotion && agrees.length ? 1 - agrees.reduce((a, b) => a + b, 0) / agrees.length : 0.35;

  // 특별 우표를 받는 장면: 어느 화면에 있든 뜬다 (body로 그린다)
  const ceremony = newBadges.length > 0 ? <BadgeCeremony badges={newBadges} onClose={closeBadge} onSend={allDone ? sendWithBadge : undefined} /> : null;

  if (hello) {
    return (
      <>
        {ceremony}
        <Backdrop motion="drift" color="#D8CDF2" wave={0.3} />
        <section className="hello" aria-labelledby="hello-title">
          <Orb colors={EMOTIONS.map((x) => x.color)} size={600} />
          <p className="hello-greet">{allDone || rec ? `${greet}, 반가워요` : `${greet}. 오늘 마음은 어떤 색인가요?`}</p>
          <h1 id="hello-title" className="hello-title">
            {allDone ? "오늘의 우표가 완성됐어요" : rec ? "다시 와 주셨네요" : "지친 날, 뭘 할지 대신 골라 드려요"}
          </h1>
          {allDone ? (
            <p className="hello-sub">
              <span>오늘 하루 수고 많았어요.</span>
              <span>다음 우표는 {left} 뒤, 내일 0시에 열려요.</span>
            </p>
          ) : rec ? (
            <p className="hello-sub">
              <span>오늘은 {EMOTION[rec.emotion].label}의 색으로 시작했어요.</span>
              <span>처방을 이어서 해 볼까요?</span>
            </p>
          ) : (
            <p className="hello-sub">
              <span>오늘 마음에 가까운 우표를 하나 눌러 보세요.</span>
              <span>해 볼 일 세 가지와 어디서 할지까지 정해 드려요.</span>
            </p>
          )}
          {!allDone && <p className="gentle">완벽한 하루가 아니어도 괜찮아요. 작은 순간들을 모아 나만의 하루를 만들어 봐요.</p>}
          {askY && yRec && (
            <div className="felt">
              {feltDone ? (
                <p className="felt-thanks">고마워요. 다음 달 처방에 꼭 반영할게요.</p>
              ) : (
                <>
                  <p className="felt-q">
                    어제 해 본 <b>{yRec.done.map((id) => ACTIVITY[id]?.title).filter(Boolean).join(", ")}</b>, 해 보니 어땠어요?
                  </p>
                  <div className="felt-btns">
                    {(
                      [
                        [1, "좋아졌어요"],
                        [0, "그저 그랬어요"],
                        [-1, "별로였어요"],
                      ] as const
                    ).map(([v, t]) => (
                      <button key={v} type="button" className="btn btn-ghost felt-btn" onClick={() => answerFelt(v)}>
                        {t}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
          {replyTo && (
            <p className="hello-reply" style={{ ["--emo2" as string]: EMOTION[replyTo.e].color }}>
              <i className="pc-drop pc-drop2" aria-hidden />
              친구의 {EMOTION[replyTo.e].label} 엽서가 와 있어요. 오늘의 우표를 완성하면 답장으로 보낼 수 있어요.
            </p>
          )}
          <div className="hello-actions">
            {allDone ? (
              <>
                <button
                  type="button"
                  className="btn btn-main btn-big"
                  onClick={() => {
                    setHello(false);
                    setFinale(true);
                  }}
                >
                  오늘의 우표 보기
                </button>
                <Link href="/calendar" className="btn btn-ghost">
                  이달의 우표첩
                </Link>
              </>
            ) : rec ? (
              <>
                <button type="button" className="btn btn-main btn-big" onClick={() => setHello(false)}>
                  오늘의 처방 이어 보기
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => {
                    startEdit();
                    setHello(false);
                  }}
                >
                  감정 다시 고르기
                </button>
              </>
            ) : (
              <>
                {/* 첫 화면에서 바로 감정 우표를 누른다: 누르면 그 감정이 골라진 채로 처방 받기 화면으로 */}
                <div className="emotions emotions-hello" role="group" aria-label="오늘의 감정 고르기">
                  {EMOTIONS.map((x) => (
                    <button
                      key={x.id}
                      type="button"
                      className="emo"
                      style={{ ["--emo" as string]: x.color, ["--emo-soft" as string]: x.soft, ["--emo-ink" as string]: x.ink }}
                      onClick={() => {
                        setEmotion(x.id);
                        setHello(false);
                        // 고른 감정은 이미 들어가 있으니, 필요한 것·메모·처방 받기 쪽으로 바로 내려 준다
                        window.setTimeout(() => document.querySelector(".needs")?.scrollIntoView({ behavior: "smooth", block: "center" }), 450);
                      }}
                    >
                      <span className="emo-paper">
                        <span className="emo-in">
                          <span className="emo-swatch" aria-hidden />
                          <span className="emo-label">{x.label}</span>
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
                <Link href="/calendar?demo=1" className="link-btn hello-demo-link">
                  며칠 쓴 모습이 궁금하면 예시로 둘러보기
                </Link>
              </>
            )}
          </div>
          {!allDone && !rec && (
            <ul className="hello-why" aria-label="Daily Hue를 쓰는 이유">
              <li style={{ ["--d" as string]: "#F6B8C8" }}>
                <b>AI 6곳의 답을 모아서</b>
                <span>ChatGPT·Gemini·Claude·네이버 등 한 곳에만 물어보면 제각각인 추천을, 기분에 맞게 골라요</span>
              </li>
              <li style={{ ["--d" as string]: "#A8D6E8" }}>
                <b>근처에서 바로</b>
                <span>처방마다 지도·검색·타이머 버튼이 있어서 고민 없이 바로 해 봐요</span>
              </li>
              <li style={{ ["--d" as string]: "#BFE0B8" }}>
                <b>해 볼수록 나에게 맞게</b>
                <span>다음 날 &ldquo;어땠어요?&rdquo;를 물어 나에게 잘 맞는 처방을 찾고, 하루는 우표로 남아 친구에게 보낼 수 있어요</span>
              </li>
            </ul>
          )}
        </section>
      </>
    );
  }

  if (finale && allDone && rec && e && day) {
    const [yy, mm] = day.split("-").map(Number);
    const days = new Date(yy, mm, 0).getDate();
    const first = `${day.slice(0, 8)}01`;
    const stamps = Array.from({ length: days }, (_, i) => addDays(first, i));
    const kept = stamps.filter((d) => diary[d]).length;
    return (
      <>
        {ceremony}
        <Backdrop motion="drift" color={e.color} wave={0.25} />
        <section className="stampday" aria-labelledby="stampday-title">
          <div className="stampday-head">
            <p className="finale-kicker">{label.long}</p>
            <h1 id="stampday-title" className="finale-title">
              오늘의 우표가 완성됐어요
            </h1>
            <p className="finale-sub">
              오늘의 마음에 해 본 일들이 스며들어, 하루가 한 장의 우표로 남았어요.
            </p>
          </div>

          <div className="stamp-stage">
            <span className="stage-glow" aria-hidden />
            <span className="tape tape-l" aria-hidden />
            <span className="tape tape-r" aria-hidden />
            <svg className="postmark" viewBox="0 0 120 120" aria-hidden>
              <defs>
                <path id="pm-ring" d="M60 60 m-41 0 a41 41 0 1 1 82 0 a41 41 0 1 1 -82 0" />
              </defs>
              <circle cx="60" cy="60" r="52" fill="none" strokeWidth="2.4" />
              <circle cx="60" cy="60" r="31" fill="none" strokeWidth="1.4" />
              <text className="pm-ring">
                <textPath href="#pm-ring" startOffset="0">
                  DAILY HUE · {day.replace(/-/g, ".")} · DAILY HUE ·
                </textPath>
              </text>
              <text className="pm-date" x="60" y="66" textAnchor="middle">
                {label.date}
              </text>
            </svg>
            <CoverCanvas spec={spec} text={text} animate={f.dataMotion} actions fileName={`오늘의 우표 ${day}.png`} />
            {musicNote}
          </div>

          {rec && <SendPostcard day={day} rec={rec} specials={earnedSpecials} />}

          {/* 내일을 기다리며: 다음 우표까지 남은 시간과 이달의 우표첩 */}
          <div className="tomorrow">
            <div className="tomorrow-wait">
              <span className="tomorrow-drop" aria-hidden />
              <div>
                <p className="tomorrow-title">다음 우표까지 {left}</p>
                <p className="tomorrow-sub">내일 0시에 새 감정 우표가 열려요. 오늘은 푹 쉬어요.</p>
              </div>
            </div>
            <div className="album">
              <div className="album-head">
                <p className="album-title">
                  {mm}월의 우표첩 <span>{kept}장</span>
                </p>
                <Link href="/calendar" className="link-btn">
                  우표첩 열기
                </Link>
              </div>
              <ol className="album-grid" aria-label={`${mm}월에 모은 우표`}>
                {stamps.map((d) => {
                  const r = diary[d];
                  const em = r ? EMOTION[r.emotion] : null;
                  const n = Number(d.slice(8));
                  return (
                    <li
                      key={d}
                      className={`album-cell${r ? " has" : ""}${d === day ? " today" : ""}${d > day ? " later" : ""}`}
                      style={em ? { ["--emo" as string]: em.color } : undefined}
                      title={em ? `${n}일 ${em.label}` : `${n}일`}
                    >
                      {r && <MiniStamp rec={r} />}
                      <span>{n}</span>
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>

          <SpecialStamps badges={badges} />

          <div className="finale-links">
            <button
              type="button"
              className="btn btn-ghost again-btn"
              onClick={() => {
                setFinale(false);
                window.scrollTo({ top: 0 });
              }}
            >
              오늘의 처방 다시 보기
            </button>
          </div>
        </section>
      </>
    );
  }

  return (
    <>
      {ceremony}
      <Backdrop motion={e?.motion ?? null} color={e?.color ?? NEUTRAL.color} wave={wave} />
      <div className={picking ? "today enter is-picking" : "today enter is-caring"}>
        <aside className="today-cover">
          <CoverCanvas spec={e ? spec : neutralSpec} text={text} animate={f.dataMotion} actions={!picking && !!rec} fileName={`오늘의 우표 ${day ?? ""}.png`} />
          {picking && <p className="cover-hint">감정을 고르면 이 우표가 그 색으로 물들어요</p>}
          {musicNote}
          {/* 받은 엽서가 있으면 처방을 하나만 해도 답장할 수 있다 (다 하면 오늘의 우표 화면에서) */}
          {!picking && rec && day && replyTo && rec.done.length > 0 && !allDone && <SendPostcard day={day} rec={rec} specials={earnedSpecials} />}
        </aside>

        <section className="today-main">
          {picking && (
            <div className="pick">
              <h1 className="pick-title">
                오늘은 <span className="nowrap">어떤 마음이에요?</span>
              </h1>
              <p className="pick-sub">뭘 해야 기분이 나아질지 고민하지 마세요. 감정을 고르면 AI 6곳이 실제로 추천한 곳으로 <b>처방 세 가지</b>를 드려요. 해 본 만큼 색이 번져 오늘의 우표가 되고, 친구에게 엽서로 보낼 수 있어요.</p>

              <div className="emotions" role="radiogroup" aria-label="오늘의 감정">
                {EMOTIONS.map((x) => (
                  <button
                    key={x.id}
                    type="button"
                    role="radio"
                    aria-checked={emotion === x.id}
                    className="emo"
                    style={{ ["--emo" as string]: x.color, ["--emo-soft" as string]: x.soft, ["--emo-ink" as string]: x.ink }}
                    onClick={() => setEmotion(x.id)}
                  >
                    <span className="emo-paper">
                      <span className="emo-in">
                        <span className="emo-swatch" aria-hidden />
                        <span className="emo-label">{x.label}</span>
                        <span className="emo-hint">{x.hint}</span>
                      </span>
                    </span>
                  </button>
                ))}
              </div>

              <fieldset className="needs" disabled={!emotion}>
                <legend>지금은 어떤 게 필요해요? (선택)</legend>
                <div className="needs-row">
                  {NEEDS.map((n) => (
                    <button key={n.id} type="button" className="need" aria-pressed={need === n.id} onClick={() => setNeed(need === n.id ? null : n.id)}>
                      {n.label}
                    </button>
                  ))}
                </div>
              </fieldset>

              <label className="memo">
                <span className="memo-label">한 줄 메모 (선택)</span>
                <textarea
                  value={memo}
                  maxLength={200}
                  rows={2}
                  placeholder="예: 어제 잠을 거의 못 자서 하루 종일 멍했어"
                  onChange={(ev) => {
                    setMemo(ev.target.value);
                    setCrisisOk(false);
                  }}
                />
                <small>메모에 나온 말에 맞춰 처방이 달라져요. 메모는 이 기기에만 저장돼요.</small>
              </label>

              {crisis && !crisisOk ? (
                <HelpPanel onContinue={() => setCrisisOk(true)} />
              ) : (
                <div className="pick-actions">
                  <button type="button" className="btn btn-main" disabled={!emotion} onClick={submit}>
                    {emotion ? `${EMOTION[emotion].label}에 맞는 처방 받기` : "감정을 먼저 골라 주세요"}
                  </button>
                  {rec && (
                    <button type="button" className="btn btn-ghost" onClick={() => setEditing(false)}>
                      그대로 두기
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {!picking && rec && e && (
            <div className="cares-wrap">
              <div className="cares-head">
                <p className="cares-kicker">{label.long}</p>
                <h1 className="cares-title">{e.care}</h1>
                <p className="cares-sub">
                  오늘의 처방 {rec.picks.length}가지예요. 해 본 것에 &lsquo;했어요&rsquo;를 누르면 그 색이 오늘의 우표에 한 방울씩 번져요.
                </p>
                <p className="gentle gentle-left">
                  <b>완벽한 하루가 아니어도 괜찮아요.</b> 하나만 해도 우표에 색이 남아요. 작은 순간들을 모아 나만의 하루를 만들어 봐요.
                </p>
                <div className="cares-tools">
                  <button type="button" className="btn btn-ghost tool-btn" onClick={startEdit}>
                    <span className="tool-ic tool-ic-drop" aria-hidden />
                    감정 다시 고르기
                  </button>
                  <Link href="/calendar" className="btn btn-ghost tool-btn">
                    <span className="tool-ic tool-ic-pal" aria-hidden />
                    이달의 팔레트 보기
                  </Link>
                </div>
              </div>

              {crisis && <HelpPanel />}

              <div className="cares">
                {rec.picks.map((id) =>
                  ACTIVITY[id] ? (
                    <CareCard
                      key={id}
                      activity={ACTIVITY[id]}
                      day={day}
                      emotion={e}
                      memo={rec.memo}
                      reason={rec.reasons?.[id] ?? "emotion"}
                      done={rec.done.includes(id)}
                      onToggle={() => toggle(id)}
                      onData={onData}
                      features={f}
                      friend={friend}
                      onFriend={(m) => {
                        setFriend(m);
                        writeLocal("dailyhue:friend", m);
                      }}
                    />
                  ) : null,
                )}
              </div>

              {rec.done.length === rec.picks.length && rec.picks.length > 0 && (
                <div className="all-done" role="status">
                  <span className="all-done-drops" aria-hidden>
                    <i />
                    <i />
                    <i />
                  </span>
                  <p className="all-done-title">오늘의 처방을 모두 했어요</p>
                  <p className="all-done-sub">세 가지 색이 번져 오늘의 우표가 완성됐어요.</p>
                  <button type="button" className="btn btn-main btn-big all-done-btn" onClick={openFinale}>
                    완성된 우표 보러 가기
                  </button>
                </div>
              )}
            </div>
          )}
        </section>
      </div>
      {toast && (
        <div className="toast" role="status">
          <span className="toast-drop" aria-hidden />
          <span className="toast-text">오늘의 처방을 다 했어요</span>
          <button type="button" className="toast-btn" onClick={openFinale}>
            완성된 우표를 보러 가요!
          </button>
          <button type="button" className="toast-x" aria-label="알림 닫기" onClick={() => setToast(false)}>
            ×
          </button>
        </div>
      )}
    </>
  );
}
