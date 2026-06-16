import { and, eq } from "drizzle-orm";
import { db, boats } from "@/db";
import { getDashboardContext } from "@/lib/auth";
import { isoToday } from "@/lib/format";
import ManualBookingForm from "./ManualBookingForm";

export const dynamic = "force-dynamic";

export default async function NewBookingPage() {
  const ctx = (await getDashboardContext())!;
  const fleet = await db
    .select({
      id: boats.id,
      name: boats.name,
      capacity: boats.capacity,
      halfDayPriceCents: boats.halfDayPriceCents,
      fullDayPriceCents: boats.fullDayPriceCents,
    })
    .from(boats)
    .where(and(eq(boats.marinaId, ctx.marina.id), eq(boats.status, "active")));

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold text-slate-900 mb-1">New manual booking</h1>
      <p className="text-sm text-slate-500 mb-6">
        For phone and walk-up customers. Conflict detection still applies —
        you can&apos;t double-book a boat.
      </p>
      <ManualBookingForm boats={fleet} minDate={isoToday()} />
    </div>
  );
}
