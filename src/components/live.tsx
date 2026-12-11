"use client";
import Link from "next/link";
import { useState } from "react";
import { Camera } from "lucide-react";
import { FacebookIcon } from "./facebook-icon";
import { useStore } from "./store";
import { Heading, Photo } from "./ui";
import { ProductCard } from "./storefront";
import { MediaPlayer } from "./video";
import { Product, money } from "@/lib/data";
import { facebookEmbedFromInput, isFacebookReplayUrl } from "@/lib/facebook";
import type { LiveSession } from "@/lib/live-types";
import { manilaDate, manilaLabel } from "@/lib/manila";
export type PublicReel = {
  id: string;
  title: string;
  description: string;
  instagramUrl: string;
  downloadsEnabled: boolean;
  asset: { id: string; provider: string } | null;
  products: Product[];
};
function timeLabel(seconds: number) {
  return `${Math.floor(seconds / 3600)
    .toString()
    .padStart(2, "0")}:${Math.floor((seconds % 3600) / 60)
    .toString()
    .padStart(2, "0")}:${(seconds % 60).toString().padStart(2, "0")}`;
}
function eventDateLabel(date: string) {
  return new Intl.DateTimeFormat("en-PH", {
    timeZone: "Asia/Manila",
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(new Date(`${date}T12:00:00+08:00`));
}
function eventMonthLabel(date: string) {
  return new Intl.DateTimeFormat("en-PH", {
    timeZone: "Asia/Manila",
    month: "long",
  }).format(new Date(`${date}T12:00:00+08:00`));
}
function eventDayLabel(date: string) {
  return new Intl.DateTimeFormat("en-PH", {
    timeZone: "Asia/Manila",
    day: "numeric",
  }).format(new Date(`${date}T12:00:00+08:00`));
}
type LiveEvent = {
  date: string;
  sessions: LiveSession[];
  products: Product[];
};
function sessionProducts(sessions: LiveSession[]) {
  const products = new Map<string, Product>();
  for (const session of sessions)
    for (const item of session.products) products.set(item.product.id, item.product);
  return [...products.values()];
}
function groupEvents(sessions: LiveSession[]): LiveEvent[] {
  const grouped = new Map<string, LiveSession[]>();
  for (const session of sessions) {
    const date = manilaDate(session.startsAt);
    grouped.set(date, [...(grouped.get(date) || []), session]);
  }
  return [...grouped.entries()].map(([date, dateSessions]) => ({
    date,
    sessions: dateSessions.sort((a, b) => a.startsAt.localeCompare(b.startsAt)),
    products: sessionProducts(dateSessions),
  }));
}
function eventTitle(event: LiveEvent) {
  const titles = event.sessions.map((session) => session.title.trim()).filter(Boolean);
  if (titles.length <= 1) return titles[0] || "Live Selling Event";
  return titles[0];
}
function LiveEventCard({ event }: { event: LiveEvent }) {
  const title = eventTitle(event);
  const extra = event.sessions.length - 1;
  return (
    <article className="live-date-card">
      <p className="live-date-month">{eventMonthLabel(event.date)}</p>
      <p className="live-date-day">
        <time dateTime={event.date}>{eventDayLabel(event.date)}</time>
      </p>
      <p className="live-date-title">{title}</p>
      {extra > 0 && <p className="live-date-more">+{extra} more session{extra === 1 ? "" : "s"}</p>}
      <Link className="btn live-date-cta" href={`/live-selling/${event.date}`}>
        View More
      </Link>
    </article>
  );
}
function LiveEventGrid({ events }: { events: LiveEvent[] }) {
  return (
    <div className="live-date-grid">
      {events.map((event) => (
        <LiveEventCard key={event.date} event={event} />
      ))}
    </div>
  );
}
function WatchLink({
  platform,
  href,
  live,
}: {
  platform: "Instagram" | "Facebook";
  href: string;
  live: boolean;
}) {
  const label = live
    ? `Watch Live on ${platform}`
    : platform === "Instagram"
      ? "Visit Instagram"
      : "Visit Facebook";
  return (
    <a className="btn" href={href} target="_blank" rel="noreferrer">
      {platform === "Instagram" ? (
        <Camera size={17} />
      ) : (
        <FacebookIcon size={17} />
      )}
      {label} ↗
    </a>
  );
}
function FacebookEmbedPlayer({
  embed,
  title,
}: {
  embed: NonNullable<LiveSession["facebookEmbed"]>;
  title: string;
}) {
  const portrait = embed.height > embed.width;
  return (
    <div className="facebook-embed">
      <div
        className="facebook-embed-player"
        style={{
          aspectRatio: `${embed.width} / ${embed.height}`,
          maxWidth: portrait ? 360 : 760,
        }}
      >
        <iframe
          src={embed.src}
          title={`${title} on Facebook`}
          allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
          allowFullScreen
          loading="lazy"
        />
      </div>
      <a
        className="btn outline"
        href={embed.href}
        target="_blank"
        rel="noreferrer"
      >
        <FacebookIcon size={17} /> Watch on Facebook ↗
      </a>
    </div>
  );
}
function SessionPanel({ session }: { session: LiveSession }) {
  const { settings } = useStore();
  const [timestamp, setTimestamp] = useState(0);
  const usesSessionLink = Boolean(session.instagramUrl || session.facebookUrl);
  const facebookReplayEmbed =
    session.facebookEmbed ?? facebookEmbedFromInput(session.facebookUrl);
  const instagramHref = usesSessionLink
    ? session.instagramUrl
    : settings.instagram;
  const facebookHref = usesSessionLink
    ? session.facebookUrl
    : settings.facebook;
  const livePlatforms = [
    ...(session.instagramUrl ? ["Instagram"] : []),
    ...(session.facebookUrl ? ["Facebook"] : []),
  ];
  return (
    <article className="live-session">
      <div className="button-row">
        <span
          className={
            "badge " + (session.status === "Live Now" ? "live-badge" : "")
          }
        >
          {session.status === "Live Now" ? "LIVE NOW" : session.status}
        </span>
        <span className="small">
          {manilaLabel(session.startsAt)} · Asia/Manila
        </span>
      </div>
      <h2>{session.title}</h2>
      {(session.trailer || session.thumbnail) && (
        <div className="live-preview">
          {session.trailer ? (
            <MediaPlayer
              assetId={session.trailer.id}
              provider={session.trailer.provider}
              poster={
                session.thumbnail ? `/api/media/${session.thumbnail.id}?w=720` : undefined
              }
            />
          ) : session.thumbnail ? (
            <Photo
              className="live-preview-image"
              src={`/api/media/${session.thumbnail.id}?w=720`}
              alt={`${session.title} preview`}
              sizes="(max-width:800px) 100vw, 720px"
            />
          ) : null}
        </div>
      )}
      {session.description && (
        <p className="preserve-lines">{session.description}</p>
      )}
      {session.status === "Live Now" && (
        <>
          {facebookReplayEmbed && (
            <FacebookEmbedPlayer
              embed={facebookReplayEmbed}
              title={session.title}
            />
          )}
          <div className="button-row">
            {instagramHref && (
              <WatchLink
                platform="Instagram"
                href={instagramHref}
                live={usesSessionLink}
              />
            )}
            {facebookHref && (
              <WatchLink
                platform="Facebook"
                href={facebookHref}
                live={usesSessionLink}
              />
            )}
          </div>
        </>
      )}
      {session.status === "Scheduled" && (
        <p>
          {livePlatforms.length
            ? `Join us on ${livePlatforms.join(" or ")} at the scheduled time.`
            : "Join us at the scheduled time; live links are added when available."}
        </p>
      )}
      {session.status === "Cancelled" && (
        <p>This session has been cancelled.</p>
      )}
      {session.status === "Completed" && (
        <>
          {session.replay ? (
            <MediaPlayer
              assetId={session.replay.id}
              provider={session.replay.provider}
              timestamp={timestamp}
            />
          ) : facebookReplayEmbed ? (
            <FacebookEmbedPlayer
              embed={facebookReplayEmbed}
              title={session.title}
            />
          ) : session.facebookUrl &&
            isFacebookReplayUrl(session.facebookUrl) ? (
            <a
              className="btn"
              href={session.facebookUrl}
              target="_blank"
              rel="noreferrer"
            >
              <FacebookIcon size={17} /> Watch replay on Facebook ↗
            </a>
          ) : (
            <p className="notice">Replay not available yet.</p>
          )}
        </>
      )}
      {(session.status === "Live Now" || session.status === "Completed") &&
        session.products.length > 0 && (
          <>
            <h3 className="live-products-heading">
              Jewelry Featured During This Live
            </h3>
            <div className="product-grid">
              {session.products.map(({ product, timestamp: featuredAt }) => (
                <div key={product.id}>
                  <ProductCard product={product} />
                  {session.replay && featuredAt !== null && (
                    <button
                      className="text-link"
                      onClick={() => setTimestamp(featuredAt)}
                    >
                      Featured at {timeLabel(featuredAt)} →
                    </button>
                  )}
                </div>
              ))}
            </div>
          </>
        )}
    </article>
  );
}
export function specValue(product: Product, keys: string[]) {
  const entries = Object.entries(product.specifications || {});
  for (const key of keys) {
    const found = entries.find(([name]) => name.toLowerCase().includes(key));
    if (found?.[1]) return found[1];
  }
  return "";
}
function LiveEventProduct({ product }: { product: Product }) {
  const size = specValue(product, ["size"]);
  const carat = specValue(product, ["carat"]);
  const metal = specValue(product, ["metal", "material"]);
  const weight = specValue(product, ["weight", "gram"]);
  const other = Object.entries(product.specifications || {})
    .filter(([name, value]) => {
      const n = name.toLowerCase();
      return value && !["size", "carat", "metal", "material", "weight", "gram"].some((k) => n.includes(k));
    })
    .map(([, value]) => value)
    .join(" · ");
  return (
    <article className="live-event-product">
      <Link className="live-event-product-image" href={`/products/${product.slug}`}>
        <Photo
          src={product.images[0] || "/image-unavailable.svg"}
          alt={product.name}
          sizes="(max-width:800px) 100vw, 25vw"
        />
      </Link>
      <div className="live-event-product-copy">
        <p className="eyebrow">{product.category}</p>
        <h3><Link href={`/products/${product.slug}`}>{product.name}</Link></h3>
        {product.description && <p className="live-event-product-desc">{product.description}</p>}
        <dl className="live-event-product-specs">
          {size && <div><dt>Size</dt><dd>{size}</dd></div>}
          {carat && <div><dt>Carat</dt><dd>{carat}</dd></div>}
          {metal && <div><dt>Metal</dt><dd>{metal}</dd></div>}
          {weight && <div><dt>Weight</dt><dd>{weight}</dd></div>}
          {other && <div><dt>Other details</dt><dd>{other}</dd></div>}
          <div><dt>Price</dt><dd>{product.price === null ? "Price Upon Inquiry" : money(product.price)}</dd></div>
        </dl>
        <Link className="text-link" href={`/products/${product.slug}`}>View product details</Link>
      </div>
    </article>
  );
}
export function LiveEventDetails({
  date,
  sessions,
}: {
  date: string;
  sessions: LiveSession[];
}) {
  const products = sessionProducts(sessions);
  const title = sessions.length === 1 ? sessions[0].title : "Live Selling Event";
  return (
    <>
      <section className="page-banner live-event-banner">
        <Link className="text-link" href="/live-selling">
          ← Back to live dates
        </Link>
        <span className="eyebrow">LIVE SELLING EVENT</span>
        <h1>{eventDateLabel(date)}</h1>
        <p>{title}</p>
      </section>
      <section className="section">
        <div className="live-event-session-list">
          {sessions.map((session) => (
            <SessionPanel key={session.id} session={session} />
          ))}
        </div>
      </section>
      <section className="section live-event-album">
        <Heading
          eyebrow="FEATURED ITEMS"
          title="Products for this live date"
          text="All products associated with this live selling event."
        />
        {products.length > 0 ? (
          <div className="live-event-products">
            {products.map((product) => (
              <LiveEventProduct key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="empty">
            <h3>No products have been listed for this event yet.</h3>
            <p>Please check back soon or contact us for availability.</p>
            <Link className="btn outline" href="/live-selling">Back to Live Selling</Link>
          </div>
        )}
      </section>
    </>
  );
}
export function LiveSelling({
  sessions,
  liveProducts,
}: {
  sessions: LiveSession[];
  liveProducts: Product[];
}) {
  const events = groupEvents(sessions).sort((a, b) => a.date.localeCompare(b.date));
  return (
    <>
      <section className="live-shop-hero" aria-label="Live selling schedule">
        <div className="live-shop-hero-media" aria-hidden="true">
          <Photo
            src="/images/backgrounds/private-jewelry-showroom.webp"
            alt=""
            sizes="100vw"
            priority
          />
        </div>
        <div className="live-shop-hero-copy">
          <h1>Shop by Live Date</h1>
        </div>
      </section>
      <section className="section live-shop-section">
        {events.length > 0 ? (
          <LiveEventGrid events={events} />
        ) : (
          <div className="empty live-shop-empty">
            <h3>No live selling events listed yet.</h3>
            <p>Please check back soon for upcoming live selling dates.</p>
          </div>
        )}
      </section>
      {liveProducts.length > 0 && (
        <section className="section">
          <Heading
            eyebrow="AVAILABLE IN LIVE SELLING"
            title="Live products"
            text="Explore live products not yet assigned to a live date."
          />
          <div className="product-grid">
            {liveProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
export function Reels({ reels }: { reels: PublicReel[] }) {
  return (
    <>
      <section className="page-banner">
        <span className="eyebrow">LITTLE MOMENTS OF BRILLIANCE</span>
        <h1>
          The jewelry <em>edit.</em>
        </h1>
        <p>Explore our published Reels and the jewelry behind each story.</p>
      </section>
      <section className="section">
        {reels.length ? (
          <div className="reels-grid">
            {reels.map((reel) => (
              <article className="reel-card" key={reel.id}>
                {reel.asset && (
                  <div className="reel-video">
                    <MediaPlayer
                      assetId={reel.asset.id}
                      provider={reel.asset.provider}
                    />
                  </div>
                )}
                <h2>{reel.title}</h2>
                <p className="preserve-lines">{reel.description}</p>
                <div className="button-row">
                  {reel.instagramUrl && (
                    <a
                      className="btn outline"
                      href={reel.instagramUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Open Instagram Reel ↗
                    </a>
                  )}
                  {reel.downloadsEnabled && reel.asset && (
                    <a
                      className="btn outline"
                      href={`/api/reels/${reel.id}/download`}
                    >
                      Download Video
                    </a>
                  )}
                </div>
                {reel.products.length > 0 && (
                  <>
                    <h3>Featured jewelry</h3>
                    <div className="reel-products">
                      {reel.products.map((product) => (
                        <ProductCard key={product.id} product={product} />
                      ))}
                    </div>
                  </>
                )}
              </article>
            ))}
          </div>
        ) : (
          <div className="empty">
            <h2>Discover our world on Instagram.</h2>
            <p>
              Visit our social profiles to explore the latest jewelry stories.
            </p>
          </div>
        )}
      </section>
    </>
  );
}
