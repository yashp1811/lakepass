import Link from "next/link";
import { desc, eq, sql } from "drizzle-orm";
import { Anchor, CalendarCheck, LifeBuoy, MapPin, QrCode } from "lucide-react";
import { db, boats, marinas, reviews } from "@/db";
import { money, BOAT_TYPE_LABELS, isoToday } from "@/lib/format";
import Stars from "@/components/Stars";
import SearchBar from "./SearchBar";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const featured = await db
    .select({
      id: boats.id,
      name: boats.name,
      type: boats.type,
      capacity: boats.capacity,
      photos: boats.photos,
      fullDayPriceCents: boats.fullDayPriceCents,
      marinaName: marinas.name,
      lake: marinas.lake,
      avgRating: sql<number>`coalesce(avg(${reviews.rating}), 0)`,
      reviewCount: sql<number>`count(${reviews.id})`,
    })
    .from(boats)
    .innerJoin(marinas, eq(boats.marinaId, marinas.id))
    .leftJoin(reviews, eq(reviews.boatId, boats.id))
    .where(eq(boats.status, "active"))
    .groupBy(boats.id, marinas.id)
    .orderBy(desc(sql`count(${reviews.id})`))
    .limit(6);

  const marinaRows = await db.select().from(marinas);

  return (
    <div>
      {/* Hero */}
      <section className="relative">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage:
              "url(https://images.unsplash.com/photo-1439066615861-d1af74d74000?auto=format&fit=crop&w=2000&q=70)",
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-slate-900/70 via-slate-900/50 to-slate-900/70" />
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 py-24 sm:py-32 text-center">
          <h1 className="text-4xl sm:text-5xl font-extrabold text-white tracking-tight">
            Rent the lake life.
          </h1>
          <p className="mt-4 text-lg text-slate-200 max-w-xl mx-auto">
            Real-time availability at partner marinas on Table Rock Lake and
            Lake Murray. Book in two minutes, check in with a QR code.
          </p>
          <div className="mt-8 max-w-3xl mx-auto">
            <SearchBar minDate={isoToday()} />
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14">
        <div className="grid sm:grid-cols-3 gap-6">
          {[
            { icon: MapPin, title: "Find your boat", text: "Search by lake, date, boat type and crew size across every partner marina." },
            { icon: CalendarCheck, title: "Book instantly", text: "Live availability, transparent pricing, add-ons and the waiver — all in one checkout." },
            { icon: QrCode, title: "Scan & go", text: "Show your QR ticket at the dock. The marina already has everything they need." },
          ].map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-2xl border border-slate-100 p-6 shadow-sm">
              <span className="w-11 h-11 rounded-xl bg-cyan-50 text-cyan-700 flex items-center justify-center mb-4">
                <Icon size={22} />
              </span>
              <h3 className="font-bold text-slate-900">{title}</h3>
              <p className="text-sm text-slate-500 mt-1.5">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Featured boats */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-6">
        <div className="flex items-end justify-between mb-5">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Crowd favorites</h2>
            <p className="text-sm text-slate-500">The most-reviewed boats across our lakes</p>
          </div>
          <Link href="/search" className="text-sm font-semibold text-cyan-700 hover:underline">
            See all boats →
          </Link>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {featured.map((b) => (
            <Link
              key={b.id}
              href={`/boats/${b.id}`}
              className="group rounded-2xl overflow-hidden border border-slate-100 shadow-sm hover:shadow-md transition bg-white"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={b.photos[0]}
                alt={b.name}
                className="h-48 w-full object-cover group-hover:scale-[1.02] transition-transform"
              />
              <div className="p-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-slate-900">{b.name}</h3>
                  <span className="text-xs font-semibold text-slate-500 bg-slate-100 rounded-full px-2.5 py-1">
                    {BOAT_TYPE_LABELS[b.type]}
                  </span>
                </div>
                <p className="text-sm text-slate-500 mt-0.5">
                  {b.marinaName} · {b.lake}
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
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Marinas */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14">
        <h2 className="text-2xl font-bold text-slate-900 mb-1">Partner marinas</h2>
        <p className="text-sm text-slate-500 mb-5">
          Four launch partners across two lakes — each running their fleet on the Lake Pass dashboard.
        </p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {marinaRows.map((m) => (
            <Link
              key={m.id}
              href={`/search?lake=${encodeURIComponent(m.lake)}`}
              className="rounded-2xl border border-slate-100 p-5 shadow-sm hover:shadow-md transition"
            >
              <span
                className="w-10 h-10 rounded-xl flex items-center justify-center text-white mb-3"
                style={{ backgroundColor: m.brandColor }}
              >
                <Anchor size={18} />
              </span>
              <h3 className="font-bold text-slate-900 leading-tight">{m.name}</h3>
              <p className="text-xs text-slate-500 mt-1">
                {m.lake} · {m.city}, {m.state}
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* Safety strip */}
      <section className="bg-slate-50 border-y border-slate-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 flex flex-col sm:flex-row items-center gap-4 justify-between">
          <div className="flex items-center gap-3">
            <LifeBuoy className="text-cyan-700" size={28} />
            <div>
              <h3 className="font-bold text-slate-900">Safety first, always</h3>
              <p className="text-sm text-slate-500">
                Digital waivers, life jackets included, and marina staff walkthroughs on every rental.
              </p>
            </div>
          </div>
          <Link
            href="/search"
            className="rounded-xl bg-cyan-700 text-white font-semibold text-sm px-6 py-3 hover:bg-cyan-800 transition"
          >
            Find a boat
          </Link>
        </div>
      </section>
    </div>
  );
}
