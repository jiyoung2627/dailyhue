/** 페이지를 옮길 때마다 새로 그려지는 틀: 내용이 살짝 떠오르며 나타난다 (globals.css .page-enter) */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
