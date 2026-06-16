"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import { createManualBooking, type ManualBookingState } from "../../actions";
import { money } from "@/lib/format";

type FleetBoat = {
  id: number;
  name: string;
  capacity: number;
  halfDayPriceCents: number;
  fullDayPriceCents: number;
};

export default function ManualBookingForm({
  boats,
  minDate,
}: {
  boats: FleetBoat[];
  minDate: string;
}) {
  const [state, formAction, pending] = useActionState<ManualBookingState, FormData>(
    createManualBooking,
    null
  );

  const input =
    "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-slate-400";
  const label = "block text-xs font-bold uppercase tracking-wide text-slate-400 mb-1.5";

  return (
    <form action={formAction} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-4">
      {state?.error && (
        <div className="rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-2.5">
          {state.error}
        </div>
      )}

      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label className={label}>Boat</label>
          <select name="boatId" required className={input}>
            {boats.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} — {money(b.fullDayPriceCents)}/day (max {b.capacity})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={label}>Date</label>
          <input type="date" name="date" min={minDate} required className={input} />
        </div>
        <div>
          <label className={label}>Time slot</label>
          <select name="slot" required className={input}>
            <option value="FULL">Full day (9 AM – 5 PM)</option>
            <option value="AM">Morning (9 AM – 1 PM)</option>
            <option value="PM">Afternoon (1 PM – 5 PM)</option>
          </select>
        </div>
        <div>
          <label className={label}>Party size</label>
          <input type="number" name="partySize" min={1} max={30} defaultValue={2} required className={input} />
        </div>
        <div>
          <label className={label}>Customer name</label>
          <input name="customerName" required className={input} />
        </div>
        <div>
          <label className={label}>Customer email</label>
          <input name="customerEmail" type="email" required className={input} />
        </div>
        <div>
          <label className={label}>Phone</label>
          <input name="customerPhone" className={input} />
        </div>
        <div>
          <label className={label}>Payment</label>
          <select name="paymentStatus" className={input}>
            <option value="unpaid">Pay at dock</option>
            <option value="paid">Already paid (card on phone)</option>
          </select>
        </div>
      </div>

      <div>
        <label className={label}>Notes (internal)</label>
        <textarea name="notes" rows={2} className={input} placeholder="e.g. repeat customer, wants the early slot" />
      </div>

      <button
        type="submit"
        disabled={pending}
        className="rounded-xl bg-slate-900 hover:bg-slate-700 text-white font-semibold text-sm px-6 py-3 transition disabled:opacity-60 flex items-center gap-2"
      >
        {pending && <Loader2 size={15} className="animate-spin" />}
        Create booking
      </button>
    </form>
  );
}
