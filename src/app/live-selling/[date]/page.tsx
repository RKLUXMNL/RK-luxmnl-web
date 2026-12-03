import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LiveEventDetails } from "@/components/live";
import { liveSessionsForDate } from "@/lib/live-selling";
import { isManilaDate } from "@/lib/manila";
export const dynamic = "force-dynamic";
function dateLabel(date: string) {
  return new Intl.DateTimeFormat("en-PH", {
    timeZone: "Asia/Manila",
    dateStyle: "long",
  }).format(new Date(`${date}T12:00:00+08:00`));
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ date: string }>;
}): Promise<Metadata> {
  const { date } = await params;
  if (!isManilaDate(date)) return { title: "Live event not found" };
  const sessions = await liveSessionsForDate(date);
  if (!sessions.length)
    return {
      title: "Live event not found",
      robots: { index: false, follow: false },
    };
  return {
    title: `Live Selling on ${dateLabel(date)} | RK Luxmnl`,
    description:
      sessions[0].description.slice(0, 160) ||
      `Explore jewelry featured during the RK Luxmnl live selling event on ${dateLabel(date)}.`,
    alternates: { canonical: `/live-selling/${date}` },
  };
}
export default async function Page({
  params,
}: {
  params: Promise<{ date: string }>;
}) {
  const { date } = await params;
  if (!isManilaDate(date)) notFound();
  const sessions = await liveSessionsForDate(date);
  if (!sessions.length) notFound();
  return <LiveEventDetails date={date} sessions={sessions} />;
}
