import { weeklyInsights } from "@/lib/insights";

/**
 * 이번 달 우표 주제 (우표를 그리는 화면에서 씀). 첫 화면 '이번 주 데이터로 본 처방'과 같은 응답을 다시 써서 API를 더 부르지 않는다.
 */
export async function GET() {
  try {
    const data = await weeklyInsights();
    return Response.json(
      { theme: data?.theme ?? null, sample: data?.sample ?? false },
      { headers: { "Cache-Control": "public, s-maxage=259200, stale-while-revalidate=604800" } },
    );
  } catch {
    return Response.json({ theme: null }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
