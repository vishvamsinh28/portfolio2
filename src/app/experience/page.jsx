import { CalendarWindow } from "@/components/apps/experience/calendar-window";
import { Schedule } from "@/components/apps/experience/schedule";

export const metadata = {
  title: "Experience",
  description: "Internships, mentorships, education and stack.",
};

export default function ExperiencePage() {
  return (
    <>
      <Schedule />
      <CalendarWindow />
    </>
  );
}
