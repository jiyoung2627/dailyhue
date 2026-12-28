/**
 * 오늘의 음악 노래 제목: Apple Music(iTunes) 공개 검색 API에서 가수의 실제 노래를 받아 온다 (키 없음, 서버에서 호출).
 * 가수는 GenRank.com 데이터로 고르고, 노래 제목은 여기서 받은 응답 그대로 쓴다 (지어내지 않는다).
 */
type ITunesSong = { trackName?: string; artistName?: string; trackViewUrl?: string; collectionName?: string; kind?: string };

const clean = (s: string) => s.replace(/\s*\([^)]*\)$/, "").trim();
const norm = (s: string) => s.toLowerCase().replace(/[\s.\-_'’]/g, "");

export async function GET(req: Request) {
  const u = new URL(req.url);
  const artist = clean((u.searchParams.get("artist") ?? "").slice(0, 60));
  const day = (u.searchParams.get("day") ?? "").slice(0, 10);
  if (!artist) return Response.json({ error: "가수 이름이 없어요." }, { status: 400 });
  try {
    const q = new URL("https://itunes.apple.com/search");
    q.searchParams.set("term", artist);
    q.searchParams.set("entity", "song");
    q.searchParams.set("country", "US"); // 한국 스토어(KR)는 이 API에서 결과를 돌려주지 않아 미국 스토어에서 찾는다
    q.searchParams.set("lang", "ko_kr");
    q.searchParams.set("limit", "25");
    const res = await fetch(q, { next: { revalidate: 60 * 60 * 24 * 7 } }); // 같은 가수는 일주일 동안 다시 묻지 않는다
    if (!res.ok) throw new Error(String(res.status));
    const data = JSON.parse(await res.text()) as { resultCount?: number; results?: ITunesSong[] };
    const songs = (data.results ?? []).filter((s) => s.kind === "song" && s.trackName && s.trackViewUrl);
    // 이름이 맞는 가수의 노래를 먼저 (검색어가 다른 가수 노래에 걸리는 걸 막는다)
    const mine = songs.filter((s) => norm(s.artistName ?? "").includes(norm(artist)) || norm(artist).includes(norm(s.artistName ?? "")));
    // 한국 가수는 영어 이름으로 올라가 있어서('성시경' → 'Sung Si Kyung') 이름이 안 맞을 수 있다.
    // 그때는 검색 결과 위쪽 다섯 곡 중 세 곡 이상이 같은 가수일 때만 그 가수로 본다.
    // 그래도 정해지지 않으면 다른 사람 노래를 내보내지 않는다 (틀린 노래보다 가수만 보여 주는 게 낫다)
    let picked = mine;
    if (!picked.length) {
      const count = new Map<string, number>();
      for (const x of songs.slice(0, 5)) count.set(x.artistName ?? "", (count.get(x.artistName ?? "") ?? 0) + 1);
      const top = [...count.entries()].sort((a, b) => b[1] - a[1])[0];
      if (top && top[0] && top[1] >= 3) picked = songs.filter((x) => x.artistName === top[0]);
    }
    const pool = picked.slice(0, 5);
    // 같은 노래가 여러 앨범에 있으면 하나만
    const uniq = pool.filter((s, i) => pool.findIndex((x) => norm(x.trackName!) === norm(s.trackName!)) === i);
    if (!uniq.length) return Response.json({ error: "노래를 찾지 못했어요." }, { status: 404, headers: { "Cache-Control": "public, s-maxage=86400" } });
    let h = 0;
    for (const c of day + artist) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    const s = uniq[h % uniq.length];
    return Response.json(
      { title: s.trackName, artist: s.artistName, url: s.trackViewUrl },
      { headers: { "Cache-Control": "public, s-maxage=604800, stale-while-revalidate=604800" } },
    );
  } catch (e) {
    return Response.json({ error: "노래 정보를 불러오지 못했어요.", why: e instanceof Error ? e.message.slice(0, 80) : "?" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
