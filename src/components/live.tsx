"use client";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Camera } from "lucide-react";
import { DateCalendar } from "./pages";
import { FacebookIcon } from "./facebook-icon";
import { useStore } from "./store";
import { Heading, Photo } from "./ui";
import { ProductCard } from "./storefront";
import { MediaPlayer } from "./video";
import { Product } from "@/lib/data";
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
function eventTimeLabel(value: string) {
  return new Intl.DateTimeFormat("en-PH", {
    timeZone: "Asia/Manila",
    timeStyle: "short",
  }).format(new Date(value));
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
    sessions: dateSessions,
    products: sessionProducts(dateSessions),
  }));
}
function eventStatus(sessions: LiveSession[]) {
  for (const status of ["Live Now", "Scheduled", "Completed", "Cancelled"])
    if (sessions.some((session) => session.status === status)) return status;
  return sessions[0]?.status || "Scheduled";
}
function LiveEventCard({ event }: { event: LiveEvent }) {
  const preview = event.sessions.find((session) => session.thumbnail)?.thumbnail;
  return (
    <article className="live-event-card">
      {preview && (
        <Link
          className="live-event-image"
          href={`/live-selling/${event.date}`}
          aria-label={`View ${eventDateLabel(event.date)} live event`}
        >
          <Photo
            src={`/api/media/${preview.id}?w=720`}
            alt={`${eventDateLabel(event.date)} live selling preview`}
            sizes="(max-width:800px) 100vw, 38vw"
          />
        </Link>
      )}
      <div className="live-event-copy">
        <span className="eyebrow">{eventStatus(event.sessions)}</span>
        <h3>
          <time dateTime={event.date}>{eventDateLabel(event.date)}</time>
        </h3>
        <div className="live-event-schedule">
          {event.sessions.map((session) => (
            <div key={session.id}>
              <strong>{eventTimeLabel(session.startsAt)}</strong>
              <span>{session.title}</span>
              <small>{session.status}</small>
            </div>
          ))}
        </div>
        {event.products.length > 0 && (
          <p className="small">
            {event.products.length} featured{" "}
            {event.products.length === 1 ? "item" : "items"}
          </p>
        )}
        <Link className="btn outline" href={`/live-selling/${event.date}`}>
          View More Details <ArrowRight size={14} />
        </Link>
      </div>
    </article>
  );
}
function LiveEventGrid({ events }: { events: LiveEvent[] }) {
  return (
    <div className="live-event-grid">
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
export function LiveEventDetails({
  date,
  sessions,
}: {
  date: string;
  sessions: LiveSession[];
}) {
  const products = sessionProducts(sessions);
  return (
    <>
      <section className="page-banner live-event-banner">
        <Link className="text-link" href="/live-selling">
          ← Back to live calendar
        </Link>
        <span className="eyebrow">LIVE SELLING EVENT</span>
        <h1>{eventDateLabel(date)}</h1>
        <p>
          {sessions.length === 1
            ? "Explore the session details and every jewelry piece featured in this live event."
            : `Explore ${sessions.length} sessions and every jewelry piece featured on this date.`}
        </p>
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
          eyebrow="LIVE EVENT ALBUM"
          title="Live items from this event"
          text="Browse the jewelry featured during this live selling date."
        />
        {products.length > 0 ? (
          <div className="product-grid">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="empty">
            <h3>No featured items have been listed yet.</h3>
            <p>Check back after the session or contact us for availability.</p>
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
  const { settings } = useStore();
  const initial =
    sessions.find((s) => s.status === "Live Now") ||
    [...sessions]
      .filter((s) => manilaDate(s.startsAt) >= manilaDate())
      .sort((a, b) => a.startsAt.localeCompare(b.startsAt))[0] ||
    sessions[0];
  const [selectedDate, setSelectedDate] = useState("");
  const events = groupEvents(sessions);
  const today = manilaDate();
  const upcoming = events
    .filter((event) => event.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date));
  const past = events
    .filter((event) => event.date < today)
    .sort((a, b) => b.date.localeCompare(a.date));
  const calendarDate = selectedDate || (initial ? manilaDate(initial.startsAt) : today);
  const selectedEvents = selectedDate
    ? events.filter((event) => event.date === selectedDate)
    : null;
  const activeSessions = sessions.filter(
    (session) => manilaDate(session.startsAt) === calendarDate,
  );
  return (
    <>
      <section className="page-banner">
        <span className="eyebrow">DISCOVER, TOGETHER</span>
        <h1>
          Live moments.
          <br />
          <em>Lasting brilliance.</em>
        </h1>
        <p>
          Join RK Luxmnl on Instagram or Facebook and revisit jewelry featured
          in our recorded sessions.
        </p>
      </section>
      <section className="section live-layout">
        <aside>
          <h2>Live Selling Calendar</h2>
          <DateCalendar
            value={calendarDate}
            onChange={setSelectedDate}
            marked={Object.fromEntries(
              events.map((event) => [
                event.date,
                eventStatus(event.sessions),
              ]),
            )}
          />
          <p className="small">
            Marked dates have published sessions. Select a date to filter the
            event list.
          </p>
          {selectedDate && (
            <button
              type="button"
              className="text-link"
              onClick={() => setSelectedDate("")}
            >
              Show all events
            </button>
          )}
          {settings.instagram && (
            <a
              className="text-link"
              href={settings.instagram}
              target="_blank"
              rel="noreferrer"
            >
              Follow RK Luxmnl on Instagram ↗
            </a>
          )}
        </aside>
        <div>
          <div className="live-event-listing">
            {selectedEvents ? (
              <section className="live-event-group">
                <div className="live-event-heading">
                  <div>
                    <span className="eyebrow">EVENT LISTING</span>
                    <h2>{eventDateLabel(selectedDate!)}</h2>
                  </div>
                  <button
                    type="button"
                    className="text-link"
                    onClick={() => setSelectedDate("")}
                  >
                    Show all events
                  </button>
                </div>
                {selectedEvents.length > 0 ? (
                  <LiveEventGrid events={selectedEvents} />
                ) : (
                  <div className="empty">
                    <h3>No events listed for this date.</h3>
                    <p>
                      Choose a marked date or visit our Instagram or Facebook
                      profile for updates.
                    </p>
                  </div>
                )}
              </section>
            ) : (
              <>
                {upcoming.length > 0 && (
                  <section className="live-event-group">
                    <div className="live-event-heading">
                      <div>
                        <span className="eyebrow">EVENT LISTING</span>
                        <h2>Upcoming Events</h2>
                      </div>
                    </div>
                    <LiveEventGrid events={upcoming} />
                  </section>
                )}
                {past.length > 0 && (
                  <section className="live-event-group">
                    <div className="live-event-heading">
                      <div>
                        <span className="eyebrow">EVENT ARCHIVE</span>
                        <h2>Past Events</h2>
                      </div>
                    </div>
                    <LiveEventGrid events={past} />
                  </section>
                )}
                {!events.length && (
                  <div className="empty">
                    <h3>No live selling events listed yet.</h3>
                    <p>
                      Visit our Instagram or Facebook profile for upcoming
                      sessions.
                    </p>
                  </div>
                )}
              </>
            )}
          </div>
          <div className="live-event-session-list">
            {activeSessions.map((session) => (
              <SessionPanel key={session.id} session={session} />
            ))}
            {!activeSessions.length && !selectedDate && (
              <div className="empty">
                <h3>No session details for this date.</h3>
                <p>Choose a marked date to view its session details.</p>
              </div>
            )}
          </div>
        </div>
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
