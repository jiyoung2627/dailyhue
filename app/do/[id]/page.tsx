import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ACTIVITY } from "@/lib/activities";
import DoScreen from "@/app/components/DoScreen";

type P = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const a = ACTIVITY[(await params).id];
  if (!a) return { title: "처방을 찾을 수 없어요" };
  const description = `오늘의 처방 '${a.title}'을 지금 바로 해 보는 화면. 순서 세 가지, 타이머나 가까운 곳 찾기, 했어요까지 한 화면에서. 출처: GenRank.com`;
  // 개인 기록을 바꾸는 화면이라 검색에는 처방 소개 페이지(/a/[id])만 올린다
  return { title: `지금 해 보기: ${a.title}`, description, robots: { index: false, follow: true }, alternates: { canonical: `/a/${a.id}` } };
}

export default async function DoPage({ params }: P) {
  const id = (await params).id;
  if (!ACTIVITY[id]) notFound();
  return <DoScreen id={id} />;
}
