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
  if (u.searchParams.get("t") === "1") {
    // 원인 확인용 (잠시만): 여러 방식으로 물어 결과 수만 돌려준다
    const tries: Record<string, string> = {
      kr: `https://itunes.apple.com/search?term=${encodeURIComponent(artist)}&entity=song&country=KR&limit=5`,
      us: `https://itunes.apple.com/search?term=${encodeURIComponent(artist)}&entity=song&country=US&limit=5`,
      plain: `https://itunes.apple.com/search?term=${encodeURIComponent(artist)}&limit=5`,
      deezer: `https://api.deezer.com/search?q=${encodeURIComponent(artist)}&limit=5`,
    };
    const out: Record<string, unknown> = {};
    for (const [k, url] of Object.entries(tries)) {
      try {
        const r = await fetch(url, { cache: "no-store", headers: { "User-Agent": "DailyHue/1.0 (+https://dailyhue.vercel.app)", Accept: "application/json" } });
        const t = await r.text();
        let n: unknown = null;
        try {
          const j = JSON.parse(t);
          n = j.resultCount ?? j.total ?? (Array.isArray(j.data) ? j.data.length : null);
          if (k === "deezer" && Array.isArray(j.data) && j.data[0]) n = `${n} ${j.data[0].title} / ${j.data[0].artist?.name}`;
        } catch {}
        out[k] = { status: r.status, n, len: t.length };
      } catch (e) {
        out[k] = { err: e instanceof Error ? e.message.slice(0, 60) : "?" };
      }
    }
    return Response.json(out, { headers: { "Cache-Control": "no-store" } });
  }
  try {
    const q = new URL("https://itunes.apple.com/search");
    q.searchParams.set("term", artist);
    q.searchParams.set("entity", "song");
    q.searchParams.set("country", "KR");
    q.searchParams.set("limit", "15");
    const res = await fetch(q, { next: { revalidate: 60 * 60 * 24 * 7 } }); // 같은 가수는 일주일 동안 다시 묻지 않는다
    if (!res.ok) throw new Error(String(res.status));
    const data = JSON.parse(await res.text()) as { resultCount?: number; results?: ITunesSong[] };
    const songs = (data.results ?? []).filter((s) => s.kind === "song" && s.trackName && s.trackViewUrl);
    // 이름이 맞는 가수의 노래를 먼저 (검색어가 다른 가수 노래에 걸리는 걸 막는다)
    const mine = songs.filter((s) => norm(s.artistName ?? "").includes(norm(artist)) || norm(artist).includes(norm(s.artistName ?? "")));
    const pool = (mine.length ? mine : songs).slice(0, 5);
    // 같은 노래가 여러 앨범에 있으면 하나만
    const uniq = pool.filter((s, i) => pool.findIndex((x) => norm(x.trackName!) === norm(s.trackName!)) === i);
    if (!uniq.length) return Response.json({ error: "노래를 찾지 못했어요.", n: data.results?.length ?? -1, k: data.results?.[0]?.kind ?? null }, { status: 404, headers: { "Cache-Control": "no-store" } });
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
