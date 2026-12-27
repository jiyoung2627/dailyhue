import { HELP_LINES } from "@/lib/safety";

/** 메모에 위험한 말이 보일 때 처방보다 먼저 보여 주는 안내 */
export default function HelpPanel({ onContinue }: { onContinue?: () => void }) {
  return (
    <section className="help" role="alert" aria-labelledby="help-title">
      <h2 id="help-title">지금 많이 힘드신 것 같아요</h2>
      <p>혼자 견디지 않아도 돼요. 지금 바로 이야기를 들어 줄 사람이 있어요. 전화는 24시간 받아요.</p>
      <ul className="help-lines">
        {HELP_LINES.map((l) => (
          <li key={l.number}>
            <a href={`tel:${l.number.replace(/-/g, "")}`} className="help-call">
              <span className="help-num">{l.number}</span>
              <span className="help-name">
                {l.name}
                <small>{l.note}</small>
              </span>
            </a>
          </li>
        ))}
      </ul>
      <p className="help-more">
        전화가 어렵다면 카카오톡 채널 &lsquo;마들랜&rsquo;에서 글로 상담할 수도 있어요.
      </p>
      {onContinue && (
        <button type="button" className="btn btn-ghost" onClick={onContinue}>
          괜찮아요, 오늘의 처방도 볼게요
        </button>
      )}
    </section>
  );
}
