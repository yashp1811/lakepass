"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import { upsertBoat, type BoatFormState } from "../../actions";

type BoatData = {
  id: number;
  name: string;
  type: string;
  capacity: number;
  horsepower: number;
  description: string;
  photos: string[];
  amenities: string[];
  restrictions: string;
  halfDayPriceCents: number;
  fullDayPriceCents: number;
  status: string;
} | null;

export default function BoatForm({ boat }: { boat: BoatData }) {
  const [state, formAction, pending] = useActionState<BoatFormState, FormData>(
    upsertBoat,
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
      {boat && <input type="hidden" name="id" value={boat.id} />}

      <div className="grid sm:grid-cols-2 gap-4">
        <div className="sm:col-span-2">
          <label className={label}>Boat name</label>
          <input name="name" defaultValue={boat?.name} required className={input} />
        </div>
        <div>
          <label className={label}>Type</label>
          <select name="type" defaultValue={boat?.type ?? "pontoon"} className={input}>
            <option value="pontoon">Pontoon</option>
            <option value="tritoon">Tritoon</option>
            <option value="ski">Ski boat</option>
            <option value="deck">Deck boat</option>
            <option value="fishing">Fishing boat</option>
            <option value="jetski">Jet ski</option>
          </select>
        </div>
        <div>
          <label className={label}>Status</label>
          <select name="status" defaultValue={boat?.status ?? "active"} className={input}>
            <option value="active">Active (bookable)</option>
            <option value="maintenance">Maintenance</option>
            <option value="inactive">Inactive (hidden)</option>
          </select>
        </div>
        <div>
          <label className={label}>Capacity (guests)</label>
          <input type="number" name="capacity" min={1} max={30} defaultValue={boat?.capacity ?? 8} required className={input} />
        </div>
        <div>
          <label className={label}>Horsepower</label>
          <input type="number" name="horsepower" min={0} defaultValue={boat?.horsepower ?? 0} className={input} />
        </div>
        <div>
          <label className={label}>Half-day price ($)</label>
          <input
            type="number"
            name="halfDayPrice"
            min={1}
            step="0.01"
            defaultValue={boat ? boat.halfDayPriceCents / 100 : 195}
            required
            className={input}
          />
        </div>
        <div>
          <label className={label}>Full-day price ($)</label>
          <input
            type="number"
            name="fullDayPrice"
            min={1}
            step="0.01"
            defaultValue={boat ? boat.fullDayPriceCents / 100 : 325}
            required
            className={input}
          />
        </div>
      </div>

      <div>
        <label className={label}>Description</label>
        <textarea name="description" rows={3} defaultValue={boat?.description} className={input} />
      </div>
      <div>
        <label className={label}>Photo URLs (one per line)</label>
        <textarea
          name="photos"
          rows={3}
          defaultValue={boat?.photos.join("\n")}
          placeholder="https://…"
          className={input + " font-mono text-xs"}
        />
      </div>
      <div>
        <label className={label}>Amenities (comma separated)</label>
        <input
          name="amenities"
          defaultValue={boat?.amenities.join(", ")}
          placeholder="Bimini top, Bluetooth stereo, Cooler"
          className={input}
        />
      </div>
      <div>
        <label className={label}>Restrictions / good to know</label>
        <input name="restrictions" defaultValue={boat?.restrictions} className={input} />
      </div>

      <button
        type="submit"
        disabled={pending}
        className="rounded-xl bg-slate-900 hover:bg-slate-700 text-white font-semibold text-sm px-6 py-3 transition disabled:opacity-60 flex items-center gap-2"
      >
        {pending && <Loader2 size={15} className="animate-spin" />}
        {boat ? "Save changes" : "Add boat"}
      </button>
    </form>
  );
}
