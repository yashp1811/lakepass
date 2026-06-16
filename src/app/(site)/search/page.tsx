import Link from "next/link";
import { and, eq, gte, inArray, lte, sql } from "drizzle-orm";
import { BookmarkPlus } from "lucide-react";
import { db, blackouts, boats, bookings, marinas, reviews, wishlist } from "@/db";
import { OCCUPYING_STATUSES, availabilityFromTaken, type Slot } from "@/lib/availability";
import { money, prettyDate, BOAT_TYPE_LABELS, isoToday } from "@/lib/format";
import { getConsumerSession } from "@/lib/consumer-auth";
import Stars from "@/components/Stars";
import WishlistButton from "@/components/WishlistButton";
import SearchBar from "../SearchBar";
import { saveSearch } from "../actions";

export const dynamic = "force-dynamic";

const ISO = /^\d{4}-\d{2}-\d{2}$/;

const SORTS: Record<string, string> = {
  rating: "Top rated",
  price_low: "Price: low to high",
  price_high: "Price: high to low",
};

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const lake = typeof sp.lake === "string" ? sp.lake : "";
  const type = typeof sp.type === "string" ? sp.type : "";
  const guests = Number(sp.guests) || 0;
  const maxPrice = Number(sp.maxPrice) || 0;
  const date = typeof sp.date === "string" && ISO.test(sp.date) ? sp.date : "";
  const sort = typeof sp.sort === "string" && sp.sort in SORTS ? sp.sort : "rating";

  const conditions = [eq(boats.status, "active")];
  if (lake) conditions.push(eq(marinas.lake, lake));
  if (type) conditions.push(eq(boats.type, type as typeof boats.$inferSelect.type));
  if (guests > 0) conditions.push(gte(boats.capacity, guests));
  if (maxPrice > 0) conditions.push(lte(boats.fullDayPriceCents, maxPrice * 100));

  const orderBy =
    sort === "price_low"
      ? sql`${boats.fullDayPriceCents} asc`
      : sort === "price_high"
        ? sql`${boats.fullDayPriceCents} desc`
        : sql`coalesce(avg(${reviews.rating}), 0) desc`;

  let rows = await db
    .select({
      id: boats.id,
      name: boats.name,
      type: boats.type,
      capacity: boats.capacity,
      photos: boats.photos,
      halfDayPriceCents: boats.halfDayPriceCents,
      fullDayPriceCents: boats.fullDayPriceCents,
      amenities: boats.amenities,
      marinaName: marinas.name,
      lake: marinas.lake,
      city: marinas.city,
      state: marinas.state,
      avgRating: sql<number>`coalesce(avg(${reviews.rating}), 0)`,
      reviewCount: sql<number>`count(${reviews.id})`,
    })
    .from(boats)
    .innerJoin(marinas, eq(boats.marinaId, marinas.id))
    .leftJoin(reviews, eq(reviews.boatId, boats.id))
    .where(and(...conditions))
    .groupBy(boats.id, marinas.id)
    .orderBy(orderBy);

  // If a date was picked, keep only boats with at least one open slot that day.
  let openSlotsByBoat: Map<number, { FULL: boolean; AM: boolean; PM: boolean }> | null = null;
  if (date && rows.length > 0) {
    const ids = rows.map((r) => r.id);
    const [taken, blocked] = await Promise.all([
      db
        .select({ boatId: bookings.boatId, slot: bookings.slot })
        .from(bookings)
        .where(
          and(
            inArray(bookings.boatId, ids),
            eq(bookings.date, date),
            inArray(bookings.status, [...OCCUPYING_STATUSES])
          )
        ),
      db
        .select({ boatId: blackouts.boatId })
        .from(blackouts)
        .where(
          and(
            inArray(blackouts.boatId, ids),
            lte(blackouts.startDate, date),
            gte(blackouts.endDate, date)
          )
        ),
    ]);
    const blockedIds = new Set(blocked.map((b) => b.boatId));
    const takenByBoat = new Map<number, Slot[]>();
    for (const t of taken) {
      const list = takenByBoat.get(t.boatId) ?? [];
      list.push(t.slot as Slot);
      takenByBoat.set(t.boatId, list);
    }
    openSlotsByBoat = new Map();
    for (const r of rows) {
      if (blockedIds.has(r.id)) {
        openSlotsByBoat.set(r.id, { FULL: false, AM: false, PM: false });
      } else {
        openSlotsByBoat.set(r.id, availabilityFromTaken(takenByBoat.get(r.id) ?? []));
      }
    }
    rows = rows.filter((r) => {
      const av = openSlotsByBoat!.get(r.id)!;
      return av.FULL || av.AM || av.PM;
    });
  }

  // Wishlist state for the signed-in consumer.
  const session = await getConsumerSession();
  let savedSet = new Set<number>();
  if (session && rows.length > 0) {
    const saved = await db
      .select({ boatId: wishlist.boatId })
      .from(wishlist)
      .where(eq(wishlist.consumerId, session.consumerId));
    savedSet = new Set(saved.map((s) => s.boatId));
  }

  // Current query string (for sort links + saving the search).
  const baseParams = new URLSearchParams();
  if (lake) baseParams.set("lake", lake);
  if (type) baseParams.set("type", type);
  if (guests) baseParams.set("guests", String(guests));
  if (maxPrice) baseParams.set("maxPrice", String(maxPrice));
  if (date) baseParams.set("date", date);
  const queryNoSort = baseParams.toString();
  const fullQuery = queryNoSort + (queryNoSort ? "&" : "") + `sort=${sort}`;
  const hasFilters = Boolean(lake || type || guests || maxPrice || date);
  const searchLabel =
    [type ? BOAT_TYPE_LABELS[type] : "", lake, guests ? `${guests}+ guests` : "", maxPrice ? `under $${maxPrice}` : ""]
      .filter(Boolean)
      .join(" · ") || "All boats";

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      <SearchBar minDate={isoToday()} />
      <div className="flex flex-wrap items-center justify-between gap-3 mt-8 mb-4">
        <h1 className="text-xl font-bold text-slate-900">
          {rows.length} boat{rows.length === 1 ? "" : "s"}
          {lake && ` on ${lake}`}
          {date && ` · ${prettyDate(date)}`}
        </h1>
        <div className="flex items-center gap-2">
          {hasFilters && (
            <form action={saveSearch}>
              <input type="hidden" name="query" value={fullQuery} />
              <input type="hidden" name="label" value={searchLabel} />
              <button className="flex items-center gap-1.5 rounded-xl border border-slate-200 text-slate-600 text-xs font-semibold px-3 py-2 hover:border-slate-400">
                <BookmarkPlus size={14} /> Save search
              </button>
            </form>
          )}
          <div className="flex items-center gap-1 text-xs">
            {Object.entries(SORTS).map(([key, label]) => (
              <Link
                key={key}
                href={`/search?${queryNoSort}${queryNoSort ? "&" : ""}sort=${key}`}
                className={
                  sort === key
                    ? "rounded-full bg-slate-900 text-white font-bold px-3 py-1.5"
                    : "rounded-full border border-slate-200 text-slate-500 font-semibold px-3 py-1.5 hover:border-slate-400"
                }
              >
                {label}
              </Link>
            ))}
          </div>
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="text-center py-20 text-slate-500">
          <p className="font-semibold text-slate-700 mb-1">No boats match those filters.</p>
          <p className="text-sm">Try another date or remove a filter.</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {rows.map((b) => {
            const av = openSlotsByBoat?.get(b.id);
            return (
              <div
                key={b.id}
                className="group rounded-2xl overflow-hidden border border-slate-100 shadow-sm hover:shadow-md transition bg-white"
              >
                <div className="relative">
                  <Link href={`/boats/${b.id}${date ? `?date=${date}` : ""}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={b.photos[0]} alt={b.name} className="h-44 w-full object-cover group-hover:scale-[1.02] transition-transform" />
                  </Link>
                  <div className="absolute top-2.5 right-2.5">
                    <WishlistButton boatId={b.id} saved={savedSet.has(b.id)} back={`/search?${fullQuery}`} />
                  </div>
                </div>
                <Link href={`/boats/${b.id}${date ? `?date=${date}` : ""}`} className="block p-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-bold text-slate-900 truncate">{b.name}</h3>
                    <span className="text-xs font-semibold text-slate-500 bg-slate-100 rounded-full px-2.5 py-1 whitespace-nowrap">
                      {BOAT_TYPE_LABELS[b.type]}
                    </span>
                  </div>
                  <p className="text-sm text-slate-500 mt-0.5">
                    {b.marinaName} · {b.lake}
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    Up to {b.capacity} guests
                    {av && (
                      <>
                        {" · "}
                        {av.FULL
                          ? "Full day available"
                          : `Only ${av.AM ? "morning" : "afternoon"} left`}
                      </>
                    )}
                  </p>
                  <div className="flex items-center justify-between mt-3">
                    <span className="flex items-center gap-1.5 text-sm text-slate-600">
                      <Stars rating={Number(b.avgRating)} />
                      <span className="text-xs text-slate-400">({b.reviewCount})</span>
                    </span>
                    <span className="text-sm">
                      <span className="font-bold text-slate-900">{money(b.fullDayPriceCents)}</span>
                      <span className="text-slate-400"> / day</span>
                    </span>
                  </div>
                </Link>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
