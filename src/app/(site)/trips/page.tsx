import Link from "next/link";
import { desc, eq, or } from "drizzle-orm";
import { db, boats, bookings, marinas } from "@/db";
import { getConsumerSession } from "@/lib/consumer-auth";
import TripList from "./TripList";
import GuestTripLookup from "./GuestTripLookup";

export const dynamic = "force-dynamic";

export default async function TripsPage() {
  const session = await getConsumerSession();

  // Signed in → show the account's trips automatically (by account link OR the
  // email on file, so pre-account bookings show too).
  if (session) {
    const rows = await db
      .select({
        code: bookings.code,
        date: bookings.date,
        slot: bookings.slot,
        status: bookings.status,
        totalCents: bookings.totalCents,
        partySize: bookings.partySize,
        boatName: boats.name,
        marinaName: marinas.name,
        lake: marinas.lake,
      })
      .from(bookings)
      .innerJoin(boats, eq(bookings.boatId, boats.id))
      .innerJoin(marinas, eq(bookings.marinaId, marinas.id))
      .where(
        or(
          eq(bookings.consumerId, session.consumerId),
          eq(bookings.customerEmail, session.email.toLowerCase())
        )
      )
      .orderBy(desc(bookings.date))
      .limit(100);

    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12">
        <h1 className="text-2xl font-extrabold text-slate-900">My trips</h1>
        <p className="text-sm text-slate-500 mt-1 mb-6">
          Signed in as {session.email}. Completed trips can be reviewed from their ticket.
        </p>
        <TripList trips={rows} />
      </div>
    );
  }

  // Guest → email lookup.
  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12">
      <h1 className="text-2xl font-extrabold text-slate-900">My trips</h1>
      <p className="text-sm text-slate-500 mt-1">
        Enter the email you booked with to find your tickets — or{" "}
        <Link href="/account?next=/trips" className="text-cyan-700 font-semibold hover:underline">
          sign in
        </Link>{" "}
        to see them all automatically.
      </p>
      <GuestTripLookup />
    </div>
  );
}
