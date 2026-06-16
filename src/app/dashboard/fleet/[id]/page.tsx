import { notFound, redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db, blackouts, boats } from "@/db";
import { getDashboardContext } from "@/lib/auth";
import { prettyDate, isoToday } from "@/lib/format";
import { addBlackout, deleteBlackout } from "../../actions";
import BoatForm from "./BoatForm";

export const dynamic = "force-dynamic";

export default async function EditBoatPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const ctx = (await getDashboardContext())!;
  if (ctx.session.role === "staff") redirect("/dashboard");
  const { id } = await params;

  const isNew = id === "new";
  let boat = null;
  let blackoutRows: (typeof blackouts.$inferSelect)[] = [];

  if (!isNew) {
    const boatId = Number(id);
    if (!Number.isInteger(boatId)) notFound();
    const [row] = await db
      .select()
      .from(boats)
      .where(and(eq(boats.id, boatId), eq(boats.marinaId, ctx.marina.id)));
    if (!row) notFound();
    boat = row;
    blackoutRows = await db
      .select()
      .from(blackouts)
      .where(eq(blackouts.boatId, boatId))
      .orderBy(blackouts.startDate);
  }

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold text-slate-900 mb-6">
        {isNew ? "Add a boat" : `Edit ${boat!.name}`}
      </h1>

      <BoatForm
        boat={
          boat && {
            id: boat.id,
            name: boat.name,
            type: boat.type,
            capacity: boat.capacity,
            horsepower: boat.horsepower,
            description: boat.description,
            photos: boat.photos,
            amenities: boat.amenities,
            restrictions: boat.restrictions,
            halfDayPriceCents: boat.halfDayPriceCents,
            fullDayPriceCents: boat.fullDayPriceCents,
            status: boat.status,
          }
        }
      />

      {!isNew && (
        <div className="mt-8 bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
          <h2 className="font-bold text-slate-900">Maintenance blackouts</h2>
          <p className="text-xs text-slate-500 mt-1 mb-4">
            Blocked dates can&apos;t be booked from any channel.
          </p>

          {blackoutRows.length > 0 && (
            <ul className="space-y-2 mb-5">
              {blackoutRows.map((bl) => (
                <li
                  key={bl.id}
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-4 py-2.5 text-sm"
                >
                  <span>
                    <strong>{prettyDate(bl.startDate)}</strong> →{" "}
                    <strong>{prettyDate(bl.endDate)}</strong>
                    {bl.reason && <span className="text-slate-500"> · {bl.reason}</span>}
                  </span>
                  <form action={deleteBlackout}>
                    <input type="hidden" name="id" value={bl.id} />
                    <button className="text-xs font-bold text-red-500 hover:underline">
                      Remove
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          )}

          <form action={addBlackout} className="grid sm:grid-cols-4 gap-2">
            <input type="hidden" name="boatId" value={boat!.id} />
            <input
              type="date"
              name="startDate"
              min={isoToday()}
              required
              className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-slate-400"
            />
            <input
              type="date"
              name="endDate"
              min={isoToday()}
              required
              className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-slate-400"
            />
            <input
              name="reason"
              placeholder="Reason"
              className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-slate-400"
            />
            <button className="rounded-xl bg-slate-900 hover:bg-slate-700 text-white text-sm font-semibold transition">
              Block dates
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
