import Link from "next/link";
import { and, desc, eq, gte, inArray, lte, sql } from "drizzle-orm";
import {
  ArrowUpRight,
  CalendarCheck,
  DollarSign,
  Gauge,
  Star,
} from "lucide-react";
import { db, boats, bookings, reviews } from "@/db";
import { getDashboardContext } from "@/lib/auth";
import { money, prettyDate, SLOT_LABELS, isoToday, toISODate } from "@/lib/format";
import StatusBadge from "@/components/StatusBadge";
import { BoatBookingsChart, RevenueChart } from "./Charts";
import { bookingAction } from "./actions";

export const dynamic = "force-dynamic";

const REVENUE_STATUSES = ["confirmed", "checked_in", "completed"] as const;

export default async function OverviewPage() {
  const ctx = (await getDashboardContext())!;
  const { marina, session } = ctx;

  const today = isoToday();
  const start30 = toISODate(new Date(Date.now() - 29 * 86400000));

  const [periodBookings, todayRows, ratingRow, fleet] = await Promise.all([
    db
      .select()
      .from(bookings)
      .where(
        and(
          eq(bookings.marinaId, marina.id),
          gte(bookings.date, start30),
          lte(bookings.date, today)
        )
      ),
    db
      .select({
        id: bookings.id,
        code: bookings.code,
        slot: bookings.slot,
        status: bookings.status,
        customerName: bookings.customerName,
        partySize: bookings.partySize,
        paymentStatus: bookings.paymentStatus,
        boatName: boats.name,
      })
      .from(bookings)
      .innerJoin(boats, eq(bookings.boatId, boats.id))
      .where(and(eq(bookings.marinaId, marina.id), eq(bookings.date, today)))
      .orderBy(bookings.slot),
    db
      .select({
        avg: sql<number>`coalesce(avg(${reviews.rating}), 0)`,
        count: sql<number>`count(*)`,
      })
      .from(reviews)
      .where(eq(reviews.marinaId, marina.id)),
    db.select().from(boats).where(eq(boats.marinaId, marina.id)),
  ]);

  const revenueBookings = periodBookings.filter((b) =>
    (REVENUE_STATUSES as readonly string[]).includes(b.status)
  );
  const revenue30 = revenueBookings.reduce((s, b) => s + b.totalCents, 0);
  const fees30 = revenueBookings.reduce((s, b) => s + b.feeCents, 0);

  // Utilization: each day has 2 bookable half-day units per active boat.
  const activeBoats = fleet.filter((b) => b.status === "active").length;
  const bookedUnits = revenueBookings.reduce(
    (s, b) => s + (b.slot === "FULL" ? 2 : 1),
    0
  );
  const utilization =
    activeBoats > 0 ? Math.round((bookedUnits / (activeBoats * 30 * 2)) * 100) : 0;

  // Revenue by day for the chart.
  const byDay = new Map<string, number>();
  for (let i = 0; i < 30; i++) {
    byDay.set(toISODate(new Date(Date.now() - (29 - i) * 86400000)), 0);
  }
  for (const b of revenueBookings) {
    byDay.set(b.date, (byDay.get(b.date) ?? 0) + b.totalCents);
  }
  const revenueData = [...byDay.entries()].map(([d, cents]) => ({
    day: d.slice(5).replace("-", "/"),
    revenue: Math.round(cents / 100),
  }));

  // Bookings per boat.
  const byBoat = new Map<number, number>();
  for (const b of revenueBookings) {
    byBoat.set(b.boatId, (byBoat.get(b.boatId) ?? 0) + 1);
  }
  const boatData = fleet
    .map((b) => ({ boat: b.name, bookings: byBoat.get(b.id) ?? 0 }))
    .sort((a, b) => b.bookings - a.bookings)
    .slice(0, 8);

  const recent = await db
    .select({
      id: bookings.id,
      code: bookings.code,
      date: bookings.date,
      slot: bookings.slot,
      status: bookings.status,
      source: bookings.source,
      totalCents: bookings.totalCents,
      customerName: bookings.customerName,
      boatName: boats.name,
      createdAt: bookings.createdAt,
    })
    .from(bookings)
    .innerJoin(boats, eq(bookings.boatId, boats.id))
    .where(eq(bookings.marinaId, marina.id))
    .orderBy(desc(bookings.createdAt))
    .limit(6);

  const stats = [
    {
      icon: DollarSign,
      label: "Revenue · 30 days",
      value: money(revenue30),
      sub: `${money(revenue30 - fees30)} payout after ${marina.platformFeePct}% platform fee`,
    },
    {
      icon: CalendarCheck,
      label: "Bookings · 30 days",
      value: String(revenueBookings.length),
      sub: `${todayRows.length} on the water today`,
    },
    {
      icon: Gauge,
      label: "Fleet utilization",
      value: `${utilization}%`,
      sub: `${activeBoats} active boats`,
    },
    {
      icon: Star,
      label: "Average rating",
      value: Number(ratingRow[0].avg).toFixed(1),
      sub: `${ratingRow[0].count} reviews`,
    },
  ];

  return (
    <div className="max-w-6xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Good morning, {session.name.split(" ")[0]} 👋
          </h1>
          <p className="text-sm text-slate-500">{prettyDate(today)}</p>
        </div>
        <Link
          href="/dashboard/bookings/new"
          className="rounded-xl bg-slate-900 hover:bg-slate-700 text-white text-sm font-semibold px-4 py-2.5 transition"
        >
          + New booking
        </Link>
      </div>

      {/* Stat cards */}
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {stats.map(({ icon: Icon, label, value, sub }) => (
          <div key={label} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-400 uppercase tracking-wide">
              <Icon size={14} /> {label}
            </div>
            <div className="text-2xl font-extrabold text-slate-900 mt-2">{value}</div>
            <div className="text-xs text-slate-400 mt-1">{sub}</div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-2 gap-4 mt-4">
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
          <h2 className="font-bold text-slate-900 mb-3">Revenue — last 30 days</h2>
          <RevenueChart data={revenueData} color={marina.brandColor} />
        </div>
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
          <h2 className="font-bold text-slate-900 mb-3">Bookings by boat — last 30 days</h2>
          <BoatBookingsChart data={boatData} color={marina.brandColor} />
        </div>
      </div>

      {/* Today's schedule */}
      <div className="grid lg:grid-cols-2 gap-4 mt-4">
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-bold text-slate-900">Today&apos;s rentals</h2>
            <Link href="/dashboard/checkin" className="text-xs font-semibold text-cyan-700 hover:underline">
              Check-in station →
            </Link>
          </div>
          {todayRows.length === 0 ? (
            <p className="text-sm text-slate-400 py-6 text-center">No rentals today.</p>
          ) : (
            <ul className="divide-y divide-slate-50">
              {todayRows.map((b) => (
                <li key={b.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-semibold text-sm text-slate-800 truncate">
                      {b.boatName} · {b.slot === "FULL" ? "Full day" : b.slot}
                    </div>
                    <div className="text-xs text-slate-400">
                      {b.customerName} · {b.partySize} guests ·{" "}
                      <span className="font-mono">{b.code}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <StatusBadge status={b.status} />
                    {["pending", "confirmed"].includes(b.status) && (
                      <form
                        action={async () => {
                          "use server";
                          await bookingAction(b.id, "check_in");
                        }}
                      >
                        <button className="text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1.5">
                          Check in
                        </button>
                      </form>
                    )}
                    {b.status === "checked_in" && (
                      <form
                        action={async () => {
                          "use server";
                          await bookingAction(b.id, "check_out");
                        }}
                      >
                        <button className="text-xs font-bold rounded-lg bg-slate-700 hover:bg-slate-900 text-white px-2.5 py-1.5">
                          Check out
                        </button>
                      </form>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-bold text-slate-900">Latest bookings</h2>
            <Link href="/dashboard/bookings" className="text-xs font-semibold text-cyan-700 hover:underline">
              All bookings →
            </Link>
          </div>
          <ul className="divide-y divide-slate-50">
            {recent.map((b) => (
              <li key={b.id} className="py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-semibold text-sm text-slate-800 truncate">
                    {b.customerName}
                    <span className="text-slate-400 font-normal"> · {b.boatName}</span>
                  </div>
                  <div className="text-xs text-slate-400">
                    {prettyDate(b.date)} · {SLOT_LABELS[b.slot]} ·{" "}
                    <span className="uppercase">{b.source}</span>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-bold text-sm text-slate-900">{money(b.totalCents)}</div>
                  <StatusBadge status={b.status} />
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <p className="flex items-center gap-1.5 text-xs text-slate-400 mt-6">
        <ArrowUpRight size={13} />
        Bookings from your website widget and the Lake Pass app appear here in
        real time.
      </p>
    </div>
  );
}
