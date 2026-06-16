import Link from "next/link";
import { eq } from "drizzle-orm";
import { Pencil, Ship } from "lucide-react";
import { db, boats } from "@/db";
import { getDashboardContext } from "@/lib/auth";
import { money, BOAT_TYPE_LABELS } from "@/lib/format";
import StatusBadge from "@/components/StatusBadge";

export const dynamic = "force-dynamic";

export default async function FleetPage() {
  const ctx = (await getDashboardContext())!;
  const { marina, session } = ctx;
  const fleet = await db
    .select()
    .from(boats)
    .where(eq(boats.marinaId, marina.id))
    .orderBy(boats.name);

  const canEdit = session.role !== "staff";

  return (
    <div className="max-w-6xl">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Fleet</h1>
          <p className="text-sm text-slate-500">{fleet.length} boats at {marina.name}</p>
        </div>
        {canEdit && (
          <Link
            href="/dashboard/fleet/new"
            className="rounded-xl bg-slate-900 hover:bg-slate-700 text-white text-sm font-semibold px-4 py-2.5 transition"
          >
            + Add boat
          </Link>
        )}
      </div>

      <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {fleet.map((b) => (
          <div key={b.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            {b.photos[0] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={b.photos[0]} alt={b.name} className="h-36 w-full object-cover" />
            ) : (
              <div className="h-36 bg-slate-100 flex items-center justify-center text-slate-300">
                <Ship size={36} />
              </div>
            )}
            <div className="p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-bold text-slate-900 truncate">{b.name}</h3>
                <StatusBadge status={b.status} />
              </div>
              <p className="text-xs text-slate-400 mt-1">
                {BOAT_TYPE_LABELS[b.type]} · {b.capacity} guests
                {b.horsepower > 0 && ` · ${b.horsepower} hp`}
              </p>
              <p className="text-sm mt-2">
                <span className="font-bold text-slate-900">{money(b.fullDayPriceCents)}</span>
                <span className="text-slate-400"> / day · </span>
                <span className="text-slate-600">{money(b.halfDayPriceCents)}</span>
                <span className="text-slate-400"> half day</span>
              </p>
              {canEdit && (
                <Link
                  href={`/dashboard/fleet/${b.id}`}
                  className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-cyan-700 hover:underline"
                >
                  <Pencil size={12} /> Edit boat & availability
                </Link>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
