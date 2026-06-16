import Link from "next/link";
import { and, eq, gte, lte } from "drizzle-orm";
import { ChevronLeft, ChevronRight } from "lucide-react";
import clsx from "clsx";
import { db, boats, bookings } from "@/db";
import { getDashboardContext } from "@/lib/auth";
import { isoToday } from "@/lib/format";

export const dynamic = "force-dynamic";

const SLOT_BADGE: Record<string, string> = {
  FULL: "bg-cyan-100 text-cyan-800",
  AM: "bg-amber-100 text-amber-800",
  PM: "bg-violet-100 text-violet-800",
};

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ctx = (await getDashboardContext())!;
  const { marina } = ctx;
  const sp = await searchParams;

  const now = new Date();
  const m = typeof sp.m === "string" && /^\d{4}-\d{2}$/.test(sp.m) ? sp.m : null;
  const year = m ? Number(m.slice(0, 4)) : now.getFullYear();
  const month = m ? Number(m.slice(5)) - 1 : now.getMonth();

  const lastDay = new Date(year, month + 1, 0).getDate();
  const startIso = `${year}-${String(month + 1).padStart(2, "0")}-01`;
  const endIso = `${year}-${String(month + 1).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;

  const rows = await db
    .select({
      id: bookings.id,
      code: bookings.code,
      date: bookings.date,
      slot: bookings.slot,
      status: bookings.status,
      customerName: bookings.customerName,
      boatName: boats.name,
    })
    .from(bookings)
    .innerJoin(boats, eq(bookings.boatId, boats.id))
    .where(
      and(
        eq(bookings.marinaId, marina.id),
        gte(bookings.date, startIso),
        lte(bookings.date, endIso)
      )
    );

  const byDate = new Map<string, typeof rows>();
  for (const r of rows) {
    if (["cancelled", "no_show"].includes(r.status)) continue;
    const list = byDate.get(r.date) ?? [];
    list.push(r);
    byDate.set(r.date, list);
  }

  const prev = month === 0 ? `${year - 1}-12` : `${year}-${String(month).padStart(2, "0")}`;
  const next = month === 11 ? `${year + 1}-01` : `${year}-${String(month + 2).padStart(2, "0")}`;
  const monthLabel = new Date(year, month, 1).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
  const firstDow = new Date(year, month, 1).getDay();
  const today = isoToday();

  return (
    <div className="max-w-6xl">
      <div className="flex items-center justify-between mb-5">
        <h1 className="text-2xl font-bold text-slate-900">Calendar</h1>
        <div className="flex items-center gap-2">
          <Link href={`/dashboard/calendar?m=${prev}`} className="p-2 rounded-lg border border-slate-200 hover:bg-white">
            <ChevronLeft size={16} />
          </Link>
          <span className="font-semibold text-slate-700 w-40 text-center">{monthLabel}</span>
          <Link href={`/dashboard/calendar?m=${next}`} className="p-2 rounded-lg border border-slate-200 hover:bg-white">
            <ChevronRight size={16} />
          </Link>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="grid grid-cols-7 text-center text-xs font-bold uppercase tracking-wide text-slate-400 border-b border-slate-100">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
            <div key={d} className="py-2.5">{d}</div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {Array.from({ length: firstDow }).map((_, i) => (
            <div key={`pad-${i}`} className="border-b border-r border-slate-50 min-h-28 bg-slate-50/40" />
          ))}
          {Array.from({ length: lastDay }).map((_, i) => {
            const iso = `${year}-${String(month + 1).padStart(2, "0")}-${String(i + 1).padStart(2, "0")}`;
            const dayBookings = byDate.get(iso) ?? [];
            const isToday = iso === today;
            return (
              <div
                key={iso}
                className={clsx(
                  "border-b border-r border-slate-50 min-h-28 p-1.5",
                  isToday && "bg-cyan-50/50"
                )}
              >
                <div
                  className={clsx(
                    "text-xs font-bold mb-1 w-6 h-6 flex items-center justify-center rounded-full",
                    isToday ? "bg-cyan-700 text-white" : "text-slate-500"
                  )}
                >
                  {i + 1}
                </div>
                <div className="space-y-1">
                  {dayBookings.slice(0, 3).map((b) => (
                    <Link
                      key={b.id}
                      href={`/dashboard/bookings?q=${b.code}`}
                      className={clsx(
                        "block truncate rounded px-1.5 py-0.5 text-[10px] font-semibold",
                        SLOT_BADGE[b.slot]
                      )}
                      title={`${b.boatName} — ${b.customerName} (${b.slot})`}
                    >
                      {b.slot} · {b.boatName}
                    </Link>
                  ))}
                  {dayBookings.length > 3 && (
                    <div className="text-[10px] text-slate-400 px-1.5">
                      +{dayBookings.length - 3} more
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex items-center gap-4 mt-3 text-xs text-slate-500">
        <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-cyan-100" /> Full day</span>
        <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-amber-100" /> Morning</span>
        <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-violet-100" /> Afternoon</span>
      </div>
    </div>
  );
}
