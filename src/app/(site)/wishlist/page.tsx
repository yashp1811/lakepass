import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { Heart } from "lucide-react";
import { db, boats, marinas, wishlist } from "@/db";
import { getConsumerSession } from "@/lib/consumer-auth";
import { money, BOAT_TYPE_LABELS } from "@/lib/format";
import WishlistButton from "@/components/WishlistButton";

export const dynamic = "force-dynamic";

export default async function WishlistPage() {
  const session = await getConsumerSession();

  if (!session) {
    return (
      <div className="max-w-md mx-auto px-4 sm:px-6 py-20 text-center">
        <Heart className="mx-auto mb-3 text-rose-400" size={40} />
        <h1 className="text-xl font-bold text-slate-900">Your wishlist</h1>
        <p className="text-sm text-slate-500 mt-1">
          Sign in to save boats and find them here across devices.
        </p>
        <Link
          href="/account?next=/wishlist"
          className="inline-block mt-5 rounded-xl bg-cyan-700 hover:bg-cyan-800 text-white font-semibold text-sm px-6 py-3"
        >
          Sign in
        </Link>
      </div>
    );
  }

  const rows = await db
    .select({
      id: boats.id,
      name: boats.name,
      type: boats.type,
      capacity: boats.capacity,
      photos: boats.photos,
      fullDayPriceCents: boats.fullDayPriceCents,
      status: boats.status,
      marinaName: marinas.name,
      lake: marinas.lake,
    })
    .from(wishlist)
    .innerJoin(boats, eq(wishlist.boatId, boats.id))
    .innerJoin(marinas, eq(boats.marinaId, marinas.id))
    .where(eq(wishlist.consumerId, session.consumerId))
    .orderBy(desc(wishlist.createdAt));

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
      <h1 className="text-2xl font-extrabold text-slate-900 mb-1">Your wishlist</h1>
      <p className="text-sm text-slate-500 mb-6">{rows.length} saved boat{rows.length === 1 ? "" : "s"}</p>

      {rows.length === 0 ? (
        <div className="text-center py-16 text-slate-500">
          <Heart className="mx-auto mb-3 text-slate-300" size={40} />
          <p className="font-semibold text-slate-700">No saved boats yet.</p>
          <p className="text-sm mt-1">
            Tap the heart on any boat to save it.{" "}
            <Link href="/search" className="text-cyan-700 font-semibold hover:underline">Explore boats →</Link>
          </p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {rows.map((b) => (
            <div key={b.id} className="group rounded-2xl overflow-hidden border border-slate-100 shadow-sm bg-white">
              <div className="relative">
                <Link href={`/boats/${b.id}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={b.photos[0]} alt={b.name} className="h-44 w-full object-cover" />
                </Link>
                <div className="absolute top-2.5 right-2.5">
                  <WishlistButton boatId={b.id} saved back="/wishlist" />
                </div>
              </div>
              <div className="p-4">
                <div className="flex items-center justify-between gap-2">
                  <Link href={`/boats/${b.id}`} className="font-bold text-slate-900 truncate hover:text-cyan-700">{b.name}</Link>
                  <span className="text-xs font-semibold text-slate-500 bg-slate-100 rounded-full px-2.5 py-1 whitespace-nowrap">
                    {BOAT_TYPE_LABELS[b.type]}
                  </span>
                </div>
                <p className="text-sm text-slate-500 mt-0.5">{b.marinaName} · {b.lake}</p>
                <div className="flex items-center justify-between mt-3">
                  <span className="text-sm">
                    <span className="font-bold text-slate-900">{money(b.fullDayPriceCents)}</span>
                    <span className="text-slate-400"> / day</span>
                  </span>
                  <Link href={`/boats/${b.id}`} className="text-sm font-semibold text-cyan-700 hover:underline">
                    {b.status === "active" ? "Book →" : "View →"}
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
