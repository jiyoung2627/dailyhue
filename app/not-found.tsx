import Link from "next/link";

export default function NotFound() {
  return (
    <div className="prose">
      <h1>찾는 페이지가 없어요</h1>
      <p>
        주소가 바뀌었거나 없는 처방이에요. <Link href="/">오늘의 감정</Link>부터 골라 보세요.
      </p>
    </div>
  );
}
