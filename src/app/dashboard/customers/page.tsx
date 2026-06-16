import { eq } from "drizzle-orm";
import { UserRound } from "lucide-react";
import { db, bookings } from "@/db";
import { getDashboardContext } from "@/lib/auth";
import { money, prettyDate } from "@/lib/format";

export const dynamic = "force-dynamic";

const COUNTED = ["confirmed", "checked_in", "completed"];

export default async function CustomersPage() {
  const ctx = (await getDashboardContext())!;
  const rows = await db
    .select({
      email: bookings.customerEmail,
      name: bookings.customerName,
      phone: bookings.customerPhone,
      date: bookings.date,
      status: bookings.status,
      totalCents: bookings.totalCents,
      consumerId: bookings.consumerId,
      source: bookings.source,
    })
    .from(bookings)
    .where(eq(bookings.marinaId, ctx.marina.id));

  // Aggregate into one record per customer email.
  type Cust = {
    email: string;
    name: string;
    phone: string;
    trips: number;
    spentCents: number;
    lastDate: string;
    hasAccount: boolean;
  };
  const map = new Map<string, Cust>();
  for (const r of rows) {
    const c =
      map.get(r.email) ??
      {
        email: r.email,
        name: r.name,
        phone: r.phone,
        trips: 0,
        spentCents: 0,
        lastDate: r.date,
        hasAccount: false,
      };
    if (COUNTED.includes(r.status)) {
      c.trips += 1;
      c.spentCents += r.totalCents;
    }
    if (r.phone && !c.phone) c.phone = r.phone;
    if (r.date > c.lastDate) c.lastDate = r.date;
    if (r.consumerId) c.hasAccount = true;
    map.set(r.email, c);
  }
  const customers = [...map.values()].sort((a, b) => b.spentCents - a.spentCents);

  const repeat = customers.filter((c) => c.trips > 1).length;
  const withAccount = customers.filter((c) => c.hasAccount).length;

  return (
    <div className="max-w-6xl">
      <h1 className="text-2xl font-bold text-slate-900 mb-1">Customers</h1>
      <p className="text-sm text-slate-500 mb-5">
        {customers.length} customers · {repeat} repeat · {withAccount} with a Lake Pass account
      </p>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wide text-slate-400 border-b border-slate-100">
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Contact</th>
              <th className="px-4 py-3">Trips</th>
              <th className="px-4 py-3">Lifetime value</th>
              <th className="px-4 py-3">Last trip</th>
              <th className="px-4 py-3">Account</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {customers.map((c) => (
              <tr key={c.email} className="hover:bg-slate-50/60">
                <td className="px-4 py-3">
                  <div className="font-semibold text-slate-800 flex items-center gap-2">
                    <span className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
                      <UserRound size={14} />
                    </span>
                    {c.name}
                  </div>
                </td>
                <td className="px-4 py-3 text-slate-500">
                  <div>{c.email}</div>
                  {c.phone && <div className="text-xs text-slate-400">{c.phone}</div>}
                </td>
                <td className="px-4 py-3 font-semibold text-slate-700">{c.trips}</td>
                <td className="px-4 py-3 font-bold text-slate-900">{money(c.spentCents)}</td>
                <td className="px-4 py-3 text-slate-500">{prettyDate(c.lastDate)}</td>
                <td className="px-4 py-3">
                  {c.hasAccount ? (
                    <span className="inline-flex items-center rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 text-xs font-semibold">
                      Registered
                    </span>
                  ) : (
                    <span className="inline-flex items-center rounded-full bg-slate-100 text-slate-500 border border-slate-200 px-2.5 py-0.5 text-xs font-semibold">
                      Guest
                    </span>
                  )}
                </td>
              </tr>
            ))}
            {customers.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-12 text-center text-slate-400">
                  No customers yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
