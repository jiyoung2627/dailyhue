import Link from "next/link";

/** 엽서 링크가 잘리거나 바뀌어서 읽을 수 없을 때 */
export default function PostcardNotFound() {
  return (
    <article className="prose">
      <h1>엽서를 열 수 없어요</h1>
      <p>
        엽서 링크가 메신저를 거치며 잘렸거나 바뀐 것 같아요. 엽서 내용은 링크 안에만 담겨 있어서, 주소가 한 글자라도 달라지면 읽을 수 없어요.
      </p>
      <p>보낸 사람에게 링크를 통째로 다시 보내 달라고 하거나, 링크를 길게 눌러 &lsquo;복사&rsquo;한 뒤 브라우저 주소창에 붙여 넣어 보세요.</p>
      <p>
        <Link href="/" className="btn btn-main">
          나도 오늘의 우표 만들기
        </Link>
      </p>
    </article>
  );
}
