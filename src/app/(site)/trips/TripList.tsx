import Link from "next/link";
import { Sailboat } from "lucide-react";
import { money, prettyDate, SLOT_LABELS } from "@/lib/format";
import StatusBadge from "@/components/StatusBadge";

export type Trip = {
  code: string;
  date: string;
  slot: string;
  status: string;
  totalCents: number;
  partySize: number;
  boatName: string;
  marinaName: string;
  lake: string;
};

export default function TripList({ trips }: { trips: Trip[] }) {
  if (trips.length === 0) {
    return (
      <div className="text-center py-14 text-slate-500">
        <Sailboat className="mx-auto mb-3 text-slate-300" size={40} />
        <p className="font-semibold text-slate-700">No trips yet.</p>
        <p className="text-sm mt-1">
          <Link href="/search" className="text-cyan-700 font-semibold hover:underline">
            Book your first trip
          </Link>
          .
        </p>
      </div>
    );
  }
  return (
    <ul className="space-y-3">
      {trips.map((t) => (
        <li key={t.code}>
          <Link
            href={`/ticket/${t.code}`}
            className="flex items-center justify-between gap-4 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition p-4"
          >
            <div>
              <div className="font-bold text-slate-900">{t.boatName}</div>
              <div className="text-sm text-slate-500">
                {prettyDate(t.date)} · {SLOT_LABELS[t.slot]}
              </div>
              <div className="text-xs text-slate-400 mt-0.5">
                {t.marinaName} · {t.lake} · {t.partySize} guests
              </div>
            </div>
            <div className="text-right">
              <StatusBadge status={t.status} />
              <div className="text-sm font-bold text-slate-900 mt-1.5">
                {money(t.totalCents)}
              </div>
              <div className="font-mono text-xs text-slate-400">{t.code}</div>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
