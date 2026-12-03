import { db } from "@/lib/db";
import { productDto, productInclude } from "@/lib/catalog";
import { LiveSelling } from "@/components/live";
import { publishedLiveSessions } from "@/lib/live-selling";
import { publicProductWhere } from "@/lib/public-products";
export const metadata = {
  title: "Live Selling Calendar & Replays | RK Luxmnl",
  description:
    "Join RK Luxmnl Instagram or Facebook Live sessions, watch available recordings and explore featured jewelry.",
  alternates: { canonical: "/live-selling" },
};
export default async function Page() {
  const sessions = await publishedLiveSessions();
  const associatedProductIds = new Set(
    sessions.flatMap((session) =>
      session.products.map((item) => item.product.id),
    ),
  );
  const liveProducts = (
    await db.product.findMany({
      where: { ...publicProductWhere(), placement: "LIVE" },
      include: productInclude,
      orderBy: { createdAt: "desc" },
    })
  )
    .map(productDto)
    .filter((product) => !associatedProductIds.has(product.id));
  return <LiveSelling sessions={sessions} liveProducts={liveProducts} />;
}
