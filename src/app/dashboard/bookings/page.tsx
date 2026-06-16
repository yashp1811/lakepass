import Link from "next/link";
import { and, desc, eq, ilike, or, sql } from "drizzle-orm";
import { db, boats, bookings } from "@/db";
import { getDashboardContext } from "@/lib/auth";
import { money, prettyDate, SLOT_LABELS } from "@/lib/format";
import StatusBadge from "@/components/StatusBadge";
import { bookingAction } from "../actions";

export const dynamic = "force-dynamic";

const FILTERS = [
  { key: "", label: "All" },
  { key: "pending", label: "Pending" },
  { key: "confirmed", label: "Confirmed" },
  { key: "checked_in", label: "On the water" },
  { key: "completed", label: "Completed" },
  { key: "cancelled", label: "Cancelled" },
  { key: "no_show", label: "No-show" },
];

export default async function BookingsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ctx = (await getDashboardContext())!;
  const { marina } = ctx;
  const sp = await searchParams;
  const status = typeof sp.status === "string" ? sp.status : "";
  const q = typeof sp.q === "string" ? sp.q.trim() : "";

  const conditions = [eq(bookings.marinaId, marina.id)];
  if (status) conditions.push(eq(bookings.status, status as typeof bookings.$inferSelect.status));
  if (q) {
    conditions.push(
      or(
        ilike(bookings.customerName, `%${q}%`),
        ilike(bookings.customerEmail, `%${q}%`),
        ilike(bookings.code, `%${q}%`)
      )!
    );
  }

  const rows = await db
    .select({
      id: bookings.id,
      code: bookings.code,
      date: bookings.date,
      slot: bookings.slot,
      status: bookings.status,
      paymentStatus: bookings.paymentStatus,
      source: bookings.source,
      totalCents: bookings.totalCents,
      customerName: bookings.customerName,
      customerEmail: bookings.customerEmail,
      partySize: bookings.partySize,
      boatName: boats.name,
    })
    .from(bookings)
    .innerJoin(boats, eq(bookings.boatId, boats.id))
    .where(and(...conditions))
    .orderBy(desc(bookings.date), desc(sql`${bookings.createdAt}`))
    .limit(100);

  return (
    <div className="max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <h1 className="text-2xl font-bold text-slate-900">Bookings</h1>
        <Link
          href="/dashboard/bookings/new"
          className="rounded-xl bg-slate-900 hover:bg-slate-700 text-white text-sm font-semibold px-4 py-2.5 transition"
        >
          + New booking
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2 mb-4">
        {FILTERS.map((f) => (
          <Link
            key={f.key}
            href={`/dashboard/bookings${f.key ? `?status=${f.key}` : ""}${q ? `${f.key ? "&" : "?"}q=${encodeURIComponent(q)}` : ""}`}
            className={
              status === f.key
                ? "rounded-full bg-slate-900 text-white text-xs font-bold px-3.5 py-1.5"
                : "rounded-full border border-slate-200 text-slate-500 text-xs font-semibold px-3.5 py-1.5 hover:border-slate-400"
            }
          >
            {f.label}
          </Link>
        ))}
        <form className="ml-auto" action="/dashboard/bookings" method="GET">
          {status && <input type="hidden" name="status" value={status} />}
          <input
            name="q"
            defaultValue={q}
            placeholder="Search name, email or code…"
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm outline-none focus:border-slate-400 w-64"
          />
        </form>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wide text-slate-400 border-b border-slate-100">
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Boat / time</th>
              <th className="px-4 py-3">Code</th>
              <th className="px-4 py-3">Source</th>
              <th className="px-4 py-3">Total</th>
              <th className="px-4 py-3">Payment</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {rows.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-12 text-center text-slate-400">
                  No bookings match.
                </td>
              </tr>
            )}
            {rows.map((b) => (
              <tr key={b.id} className="hover:bg-slate-50/60">
                <td className="px-4 py-3">
                  <div className="font-semibold text-slate-800">{b.customerName}</div>
                  <div className="text-xs text-slate-400">{b.customerEmail}</div>
                </td>
                <td className="px-4 py-3">
                  <div className="text-slate-700">{b.boatName}</div>
                  <div className="text-xs text-slate-400">
                    {prettyDate(b.date)} · {SLOT_LABELS[b.slot]} · {b.partySize}p
                  </div>
                </td>
                <td className="px-4 py-3 font-mono text-xs text-slate-500">{b.code}</td>
                <td className="px-4 py-3">
                  <span className="text-xs uppercase font-semibold text-slate-400">{b.source}</span>
                </td>
                <td className="px-4 py-3 font-bold text-slate-900">{money(b.totalCents)}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={b.paymentStatus} />
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={b.status} />
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-1.5 flex-wrap">
                    {b.status === "pending" && (
                      <ActionButton id={b.id} action="confirm" label="Confirm" cls="bg-cyan-600 hover:bg-cyan-700" />
                    )}
                    {["pending", "confirmed"].includes(b.status) && (
                      <>
                        <ActionButton id={b.id} action="check_in" label="Check in" cls="bg-emerald-600 hover:bg-emerald-700" />
                        <ActionButton id={b.id} action="no_show" label="No-show" cls="bg-orange-500 hover:bg-orange-600" />
                        <ActionButton id={b.id} action="cancel" label="Cancel" cls="bg-red-500 hover:bg-red-600" />
                      </>
                    )}
                    {b.status === "checked_in" && (
                      <ActionButton id={b.id} action="check_out" label="Check out" cls="bg-slate-700 hover:bg-slate-900" />
                    )}
                    {b.paymentStatus === "unpaid" && b.status !== "cancelled" && (
                      <ActionButton id={b.id} action="mark_paid" label="Mark paid" cls="bg-amber-500 hover:bg-amber-600" />
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-slate-400 mt-3">
        Showing up to 100 results. Cancelling a paid booking records a refund.
      </p>
    </div>
  );
}

function ActionButton({
  id,
  action,
  label,
  cls,
}: {
  id: number;
  action: "confirm" | "check_in" | "check_out" | "cancel" | "no_show" | "mark_paid";
  label: string;
  cls: string;
}) {
  return (
    <form
      action={async () => {
        "use server";
        await bookingAction(id, action);
      }}
    >
      <button className={`text-[11px] font-bold rounded-lg text-white px-2.5 py-1.5 ${cls}`}>
        {label}
      </button>
    </form>
  );
}
