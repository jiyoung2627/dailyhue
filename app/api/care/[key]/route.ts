import { ACTIVITIES } from "@/lib/activities";
import { toCare } from "@/lib/care";
import { MUSIC_KEYS } from "@/lib/music";
import { errorCode, friendlyError, getCategoryData, keyShape } from "@/lib/genrank";

/**
 * 처방 카드 하나의 AI 추천 데이터: 처방에 쓰는 업종만 허용하고, 가공한 값만 돌려준다.
 * 서버(하루 캐시) + CDN(하루) 두 겹으로 캐시해서 방문이 많아도 API 호출은 업종당 하루 몇 번뿐이다.
 */
const ALLOWED = new Set([...ACTIVITIES.map((a) => a.categoryKey), ...MUSIC_KEYS]); // 처방 업종 + 오늘의 음악 장르

export async function GET(_: Request, { params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  if (!ALLOWED.has(key)) return Response.json({ error: "처방에 쓰지 않는 업종이에요." }, { status: 404 });
  try {
    const care = toCare(await getCategoryData(key));
    if (!care.brands.length && !care.questions.length) {
      return Response.json({ error: "이 업종은 아직 AI 추천 데이터가 없어요." }, { status: 404 });
    }
    return Response.json(care, { headers: { "Cache-Control": "public, s-maxage=259200, stale-while-revalidate=604800" } });
  } catch (e) {
    console.error("care", key, errorCode(e));
    return Response.json({ error: friendlyError(e), code: errorCode(e) + (errorCode(e).includes("header") ? ` ${keyShape()}` : "") }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
