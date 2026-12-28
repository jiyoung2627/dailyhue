import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EMOTION } from "@/lib/emotions";
import { dayLabel } from "@/lib/format";
import { decodePostcard } from "@/lib/postcard";
import PostcardView from "../../components/PostcardView";

type P = { params: Promise<{ code: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const card = decodePostcard((await params).code);
  if (!card) return { title: "엽서를 열 수 없어요" };
  const title = `${dayLabel(card.d).long}의 우표 엽서가 도착했어요`;
  const description = `${EMOTION[card.e].label}의 색으로 시작한 하루가 한 장의 우표가 됐어요.${card.s ? ` 오늘의 음악: ${card.s.ti ? `${card.s.ti} - ` : ""}${card.s.ar}.` : ""} Daily Hue에서 나도 오늘의 우표를 만들어 보세요.`;
  // 엽서는 한 사람에게 보내는 것이라 검색에 올리지 않는다
  return { title, description, robots: { index: false, follow: true }, openGraph: { title, description } };
}

export default async function PostcardPage({ params }: P) {
  const card = decodePostcard((await params).code);
  if (!card) notFound();
  return (
    <>
      <PostcardView card={card} />
      <p className="pc-cta">
        <Link href={`/?reply=${(await params).code}`} className="btn btn-main btn-big">
          오늘의 우표 만들어 답장하기
        </Link>
        <span className="pc-cta-sub">감정 하나만 고르면 나도 오늘의 우표를 만들고, 완성하면 답장 엽서로 보낼 수 있어요.</span>
      </p>
    </>
  );
}
