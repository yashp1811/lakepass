import { notFound } from "next/navigation";
import Link from "next/link";
import QRCode from "qrcode";
import { eq } from "drizzle-orm";
import {
  Anchor,
  CalendarDays,
  CloudSun,
  MapPin,
  Phone,
  Users,
} from "lucide-react";
import { db, boats, bookings, marinas, reviews } from "@/db";
import { money, prettyDate, SLOT_LABELS } from "@/lib/format";
import StatusBadge from "@/components/StatusBadge";
import ReviewForm from "@/components/booking/ReviewForm";

export const dynamic = "force-dynamic";

export default async function TicketPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const [booking] = await db
    .select()
    .from(bookings)
    .where(eq(bookings.code, code.toUpperCase()));
  if (!booking) notFound();

  const [[boat], [marina], existingReview] = await Promise.all([
    db.select().from(boats).where(eq(boats.id, booking.boatId)),
    db.select().from(marinas).where(eq(marinas.id, booking.marinaId)),
    db.select({ id: reviews.id }).from(reviews).where(eq(reviews.bookingId, booking.id)),
  ]);
  const canReview = booking.status === "completed" && existingReview.length === 0;
  const alreadyReviewed = booking.status === "completed" && existingReview.length > 0;

  const qr = await QRCode.toDataURL(booking.code, { width: 240, margin: 1 });
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${marina.lat},${marina.lng}`;

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-10">
      <div className="text-center mb-6">
        <h1 className="text-2xl font-extrabold text-slate-900">You&apos;re going boating! 🛥️</h1>
        <p className="text-slate-500 text-sm mt-1">
          Confirmation sent to {booking.customerEmail}
        </p>
      </div>

      {/* Ticket */}
      <div className="rounded-3xl border border-slate-200 shadow-xl overflow-hidden bg-white">
        <div
          className="px-6 py-4 text-white flex items-center justify-between"
          style={{ backgroundColor: marina.brandColor }}
        >
          <span className="flex items-center gap-2 font-bold">
            <Anchor size={18} /> {marina.name}
          </span>
          <StatusBadge status={booking.status} />
        </div>

        <div className="p-6 sm:flex gap-6">
          <div className="flex flex-col items-center shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qr} alt="Booking QR code" className="rounded-2xl border border-slate-200" />
            <div className="font-mono text-xl font-bold tracking-widest text-slate-900 mt-3">
              {booking.code}
            </div>
            <p className="text-[11px] text-slate-400 mt-1">Show at the dock to check in</p>
          </div>

          <div className="mt-6 sm:mt-0 flex-1 space-y-3 text-sm">
            <h2 className="text-lg font-bold text-slate-900">{boat.name}</h2>
            <p className="flex items-center gap-2 text-slate-600">
              <CalendarDays size={15} className="text-slate-400" />
              {prettyDate(booking.date)} · {SLOT_LABELS[booking.slot]}
            </p>
            <p className="flex items-center gap-2 text-slate-600">
              <Users size={15} className="text-slate-400" />
              {booking.partySize} guest{booking.partySize === 1 ? "" : "s"} ·{" "}
              {booking.customerName}
            </p>
            <p className="flex items-center gap-2 text-slate-600">
              <MapPin size={15} className="text-slate-400" />
              {marina.lake} · {marina.city}, {marina.state}{" "}
              <a href={mapsUrl} target="_blank" className="text-cyan-700 font-semibold hover:underline">
                Directions
              </a>
            </p>
            <p className="flex items-center gap-2 text-slate-600">
              <Phone size={15} className="text-slate-400" /> {marina.phone}
            </p>

            <div className="border-t border-dashed border-slate-200 pt-3">
              <div className="flex justify-between text-slate-600">
                <span>Boat rental</span>
                <span>{money(booking.subtotalCents)}</span>
              </div>
              {booking.addOnsSnapshot.map((a, i) => (
                <div key={i} className="flex justify-between text-slate-600 mt-1">
                  <span>{a.name}</span>
                  <span>{money(a.priceCents)}</span>
                </div>
              ))}
              <div className="flex justify-between font-bold text-slate-900 mt-2">
                <span>Total {booking.paymentStatus === "paid" ? "paid" : "due at dock"}</span>
                <span>{money(booking.totalCents)}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-slate-50 border-t border-slate-100 px-6 py-4 text-xs text-slate-500 space-y-1.5">
          <p className="flex items-center gap-2">
            <CloudSun size={14} className="text-slate-400" />
            Arrive 20 minutes early for the safety walkthrough. Check the forecast
            before you head out — the marina will call if conditions change.
          </p>
          <p>
            Waiver: {booking.waiverSignedAt ? "signed electronically at booking" : "to be signed at check-in"} ·
            Life jackets are provided for your whole crew.
          </p>
        </div>
      </div>

      {canReview && (
        <div className="mt-6 bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
          <h2 className="font-bold text-slate-900">How was your trip?</h2>
          <p className="text-sm text-slate-500 mb-4">
            Leave a review for {boat.name} — it helps other boaters and the marina.
          </p>
          <ReviewForm code={booking.code} />
        </div>
      )}
      {alreadyReviewed && (
        <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 text-emerald-700 text-sm px-5 py-4 text-center">
          Thanks for reviewing this trip! ⭐
        </div>
      )}

      <div className="text-center mt-6">
        <Link href="/trips" className="text-sm font-semibold text-cyan-700 hover:underline">
          View all my trips →
        </Link>
      </div>
    </div>
  );
}
