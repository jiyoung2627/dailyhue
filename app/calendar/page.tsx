import type { Metadata } from "next";
import Calendar from "../components/Calendar";

export const metadata: Metadata = {
  title: "이번 달의 표지들",
  description: "날마다의 감정 표지가 모인 달력, 다음 날 기분이 나아졌던 처방, 다음 달 처방까지. 기록은 이 기기에만 저장돼요.",
  alternates: { canonical: "/calendar" },
};

export default function CalendarPage() {
  return <Calendar />;
}
