import Link from "next/link";
import { eq, sql } from "drizzle-orm";
import { Anchor, Clock, MapPin, Phone } from "lucide-react";
import { db, boats, marinas } from "@/db";
import MarinaMap, { type MapMarina } from "./MarinaMap";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Partner marinas — Lake Pass",
};

export default async function MarinasPage() {
  const rows = await db
    .select({
      id: marinas.id,
      name: marinas.name,
      lake: marinas.lake,
      city: marinas.city,
      state: marinas.state,
      address: marinas.address,
      phone: marinas.phone,
      hours: marinas.hours,
      description: marinas.description,
      lat: marinas.lat,
      lng: marinas.lng,
      brandColor: marinas.brandColor,
      boatCount: sql<number>`count(${boats.id})`,
    })
    .from(marinas)
    .leftJoin(boats, eq(boats.marinaId, marinas.id))
    .groupBy(marinas.id)
    .orderBy(marinas.lake, marinas.name);

  const mapMarinas: MapMarina[] = rows.map((m) => ({
    id: m.id,
    name: m.name,
    lake: m.lake,
    city: m.city,
    state: m.state,
    lat: m.lat,
    lng: m.lng,
    brandColor: m.brandColor,
    boatCount: Number(m.boatCount),
  }));

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
      <h1 className="text-2xl font-extrabold text-slate-900">Partner marinas</h1>
      <p className="text-sm text-slate-500 mt-1 mb-6">
        Four launch partners across Table Rock Lake and Lake Murray. Tap a pin to
        see boats at that marina.
      </p>

      <MarinaMap marinas={mapMarinas} />

      <div className="grid sm:grid-cols-2 gap-5 mt-6">
        {rows.map((m) => (
          <div key={m.id} className="rounded-2xl border border-slate-100 shadow-sm p-5">
            <div className="flex items-start gap-3">
              <span
                className="w-11 h-11 rounded-xl flex items-center justify-center text-white shrink-0"
                style={{ backgroundColor: m.brandColor }}
              >
                <Anchor size={18} />
              </span>
              <div className="min-w-0">
                <h2 className="font-bold text-slate-900">{m.name}</h2>
                <p className="text-xs text-slate-500">
                  {m.lake} · {Number(m.boatCount)} boats
                </p>
              </div>
              <Link
                href={`/search?lake=${encodeURIComponent(m.lake)}`}
                className="ml-auto text-sm font-semibold text-cyan-700 hover:underline whitespace-nowrap"
              >
                View boats →
              </Link>
            </div>
            <p className="text-sm text-slate-600 mt-3">{m.description}</p>
            <div className="mt-3 space-y-1.5 text-xs text-slate-500">
              <p className="flex items-center gap-2">
                <MapPin size={13} /> {m.address || `${m.city}, ${m.state}`}
              </p>
              {m.hours && (
                <p className="flex items-center gap-2">
                  <Clock size={13} /> {m.hours}
                </p>
              )}
              <p className="flex items-center gap-2">
                <Phone size={13} /> {m.phone}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
