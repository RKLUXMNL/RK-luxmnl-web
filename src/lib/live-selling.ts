import type { Prisma } from "@prisma/client";
import { productDto, productInclude } from "./catalog";
import { db } from "./db";
import { facebookEmbedFromInput } from "./facebook";
import type { LiveSession } from "./live-types";
import { isManilaDate } from "./manila";
import { publicProductWhere } from "./public-products";
export const liveSessionInclude = {
  replay: true,
  thumbnail: true,
  trailer: true,
  products: {
    where: { product: publicProductWhere() },
    include: { product: { include: productInclude } },
    orderBy: { position: "asc" as const },
  },
} satisfies Prisma.LiveSellingSessionInclude;
type LiveSessionRow = Prisma.LiveSellingSessionGetPayload<{
  include: typeof liveSessionInclude;
}>;
function liveSessionDto(row: LiveSessionRow): LiveSession {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    startsAt: row.startsAt.toISOString(),
    status: row.status,
    instagramUrl: row.instagramUrl,
    facebookUrl: row.facebookUrl,
    facebookEmbed: row.facebookEmbedUrl
      ? facebookEmbedFromInput(row.facebookEmbedUrl)
      : null,
    replay:
      row.replay?.state === "ready"
        ? { id: row.replay.id, provider: row.replay.provider }
        : null,
    thumbnail:
      row.thumbnail?.state === "ready" ? { id: row.thumbnail.id } : null,
    trailer:
      row.trailer?.state === "ready"
        ? { id: row.trailer.id, provider: row.trailer.provider }
        : null,
    products: row.products.map((item) => ({
      product: productDto(item.product),
      timestamp: item.timestamp,
    })),
  };
}
async function findSessions(where: Prisma.LiveSellingSessionWhereInput) {
  const rows = await db.liveSellingSession.findMany({
    where,
    include: liveSessionInclude,
    orderBy: { startsAt: "desc" },
  });
  return rows.map(liveSessionDto);
}
export function publishedLiveSessions() {
  return findSessions({ published: true });
}
export function liveSessionsForDate(date: string) {
  if (!isManilaDate(date)) return Promise.resolve([] as LiveSession[]);
  const start = new Date(`${date}T00:00:00+08:00`);
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  return findSessions({
    published: true,
    startsAt: { gte: start, lt: end },
  });
}
