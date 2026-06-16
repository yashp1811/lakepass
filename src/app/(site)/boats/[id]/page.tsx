import { notFound } from "next/navigation";
import { and, desc, eq } from "drizzle-orm";
import { Anchor, Check, MapPin, ShieldAlert, Users } from "lucide-react";
import { db, addOns, boats, marinas, reviews, wishlist } from "@/db";
import { BOAT_TYPE_LABELS } from "@/lib/format";
import { getCurrentConsumer } from "@/lib/consumer-auth";
import Stars from "@/components/Stars";
import WishlistButton from "@/components/WishlistButton";
import BookingFlow from "@/components/booking/BookingFlow";

export const dynamic = "force-dynamic";

export default async function BoatPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const boatId = Number(id);
  if (!Number.isInteger(boatId)) notFound();

  const [boat] = await db.select().from(boats).where(eq(boats.id, boatId));
  if (!boat || boat.status === "inactive") notFound();

  const consumer = await getCurrentConsumer();

  const [[marina], addOnRows, reviewRows, savedRows] = await Promise.all([
    db.select().from(marinas).where(eq(marinas.id, boat.marinaId)),
    db
      .select()
      .from(addOns)
      .where(and(eq(addOns.marinaId, boat.marinaId), eq(addOns.active, true))),
    db
      .select()
      .from(reviews)
      .where(eq(reviews.boatId, boat.id))
      .orderBy(desc(reviews.createdAt))
      .limit(12),
    consumer
      ? db
          .select({ id: wishlist.id })
          .from(wishlist)
          .where(and(eq(wishlist.consumerId, consumer.id), eq(wishlist.boatId, boatId)))
      : Promise.resolve([]),
  ]);
  const saved = savedRows.length > 0;

  const avgRating =
    reviewRows.length > 0
      ? reviewRows.reduce((s, r) => s + r.rating, 0) / reviewRows.length
      : 0;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      {/* Gallery */}
      <div className="grid sm:grid-cols-3 gap-2 rounded-2xl overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={boat.photos[0]}
          alt={boat.name}
          className="sm:col-span-2 h-72 sm:h-96 w-full object-cover"
        />
        <div className="hidden sm:grid grid-rows-2 gap-2">
          {boat.photos.slice(1, 3).map((p, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={i} src={p} alt={`${boat.name} ${i + 2}`} className="h-full w-full object-cover" />
          ))}
          {boat.photos.length < 3 && (
            <div className="bg-slate-100 flex items-center justify-center text-slate-300">
              <Anchor size={40} />
            </div>
          )}
        </div>
      </div>

      <div className="grid lg:grid-cols-[1fr_400px] gap-10 mt-8">
        {/* Left: details */}
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-extrabold text-slate-900">{boat.name}</h1>
            <span className="text-xs font-semibold text-slate-500 bg-slate-100 rounded-full px-3 py-1">
              {BOAT_TYPE_LABELS[boat.type]}
            </span>
            {boat.status === "maintenance" && (
              <span className="text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded-full px-3 py-1">
                Temporarily unavailable — maintenance
              </span>
            )}
            <div className="ml-auto">
              <WishlistButton boatId={boat.id} saved={saved} back={`/boats/${boat.id}`} variant="full" />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 mt-2 text-sm text-slate-500">
            <span className="flex items-center gap-1.5">
              <MapPin size={15} />
              {marina.name} · {marina.lake} · {marina.city}, {marina.state}
            </span>
            <span className="flex items-center gap-1.5">
              <Users size={15} /> Up to {boat.capacity} guests
            </span>
            {reviewRows.length > 0 && (
              <span className="flex items-center gap-1.5">
                <Stars rating={avgRating} />
                <span>
                  {avgRating.toFixed(1)} ({reviewRows.length} reviews)
                </span>
              </span>
            )}
          </div>

          <p className="mt-5 text-slate-700 leading-relaxed">{boat.description}</p>

          <h2 className="mt-8 font-bold text-slate-900">What&apos;s on board</h2>
          <ul className="grid sm:grid-cols-2 gap-2 mt-3">
            {boat.amenities.map((a) => (
              <li key={a} className="flex items-center gap-2 text-sm text-slate-600">
                <Check size={15} className="text-emerald-600 shrink-0" /> {a}
              </li>
            ))}
          </ul>

          {boat.restrictions && (
            <div className="mt-6 rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 flex gap-3 text-sm text-amber-800">
              <ShieldAlert size={18} className="shrink-0 mt-0.5" />
              <div>
                <strong>Good to know:</strong> {boat.restrictions}
              </div>
            </div>
          )}

          <h2 className="mt-10 font-bold text-slate-900">
            Reviews {reviewRows.length > 0 && `(${reviewRows.length})`}
          </h2>
          {reviewRows.length === 0 ? (
            <p className="text-sm text-slate-500 mt-2">No reviews yet — be the first on the water.</p>
          ) : (
            <div className="grid sm:grid-cols-2 gap-4 mt-4">
              {reviewRows.map((r) => (
                <div key={r.id} className="rounded-2xl border border-slate-100 p-4 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm text-slate-800">{r.customerName}</span>
                    <Stars rating={r.rating} />
                  </div>
                  <p className="text-sm text-slate-600 mt-2">{r.comment}</p>
                </div>
              ))}
            </div>
          )}

          <h2 className="mt-10 font-bold text-slate-900">About the marina</h2>
          <div className="mt-3 rounded-2xl border border-slate-100 p-5 shadow-sm flex gap-4">
            <span
              className="w-12 h-12 rounded-xl flex items-center justify-center text-white shrink-0"
              style={{ backgroundColor: marina.brandColor }}
            >
              <Anchor size={20} />
            </span>
            <div>
              <h3 className="font-bold text-slate-900">{marina.name}</h3>
              <p className="text-sm text-slate-500 mt-1">{marina.description}</p>
              <p className="text-xs text-slate-400 mt-2">
                {marina.phone} · {marina.email}
              </p>
            </div>
          </div>
        </div>

        {/* Right: booking card */}
        <div>
          <div className="lg:sticky lg:top-24 rounded-2xl border border-slate-200 shadow-lg p-5 bg-white">
            <BookingFlow
              boat={{
                id: boat.id,
                name: boat.name,
                capacity: boat.capacity,
                halfDayPriceCents: boat.halfDayPriceCents,
                fullDayPriceCents: boat.fullDayPriceCents,
              }}
              addOns={addOnRows.map((a) => ({
                id: a.id,
                name: a.name,
                description: a.description,
                priceCents: a.priceCents,
              }))}
              source="consumer"
              primary={marina.brandColor}
              prefill={
                consumer
                  ? {
                      name: consumer.name,
                      email: consumer.email,
                      phone: consumer.phone,
                      cardBrand: consumer.cardBrand,
                      cardLast4: consumer.cardLast4,
                    }
                  : undefined
              }
            />
          </div>
        </div>
      </div>
    </div>
  );
}
