import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, addOns } from "@/db";
import { getDashboardContext } from "@/lib/auth";
import { money } from "@/lib/format";
import StatusBadge from "@/components/StatusBadge";
import { createAddOn, toggleAddOn } from "../actions";

export const dynamic = "force-dynamic";

export default async function AddOnsPage() {
  const ctx = (await getDashboardContext())!;
  if (ctx.session.role === "staff") redirect("/dashboard");
  const rows = await db
    .select()
    .from(addOns)
    .where(eq(addOns.marinaId, ctx.marina.id))
    .orderBy(addOns.name);

  const input =
    "rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-slate-400";

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-bold text-slate-900 mb-1">Add-ons</h1>
      <p className="text-sm text-slate-500 mb-6">
        Extras offered at checkout on the app, website widget and manual bookings.
      </p>

      <form
        action={createAddOn}
        className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 grid sm:grid-cols-[1fr_2fr_120px_auto] gap-2 mb-6"
      >
        <input name="name" required placeholder="Name" className={input} />
        <input name="description" placeholder="Description" className={input} />
        <input name="price" type="number" min={1} step="0.01" required placeholder="Price $" className={input} />
        <button className="rounded-xl bg-slate-900 hover:bg-slate-700 text-white text-sm font-semibold px-5 transition">
          Add
        </button>
      </form>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm divide-y divide-slate-50">
        {rows.map((a) => (
          <div key={a.id} className="flex items-center justify-between gap-4 px-5 py-4">
            <div className="min-w-0">
              <div className="font-semibold text-slate-800">{a.name}</div>
              <div className="text-xs text-slate-400 truncate">{a.description}</div>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <span className="font-bold text-slate-900">{money(a.priceCents)}</span>
              <StatusBadge status={a.active ? "active" : "inactive"} />
              <form action={toggleAddOn}>
                <input type="hidden" name="id" value={a.id} />
                <button className="text-xs font-bold text-cyan-700 hover:underline">
                  {a.active ? "Disable" : "Enable"}
                </button>
              </form>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
