import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { db, boats, bookings, marinas } from "@/db";

export const dynamic = "force-dynamic";

/** Trip lookup by customer email (+ optional booking code). */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const email = (searchParams.get("email") ?? "").toLowerCase().trim();
  const code = (searchParams.get("code") ?? "").toUpperCase().trim();

  if (!email) {
    return NextResponse.json({ error: "Email required" }, { status: 400 });
  }

  const where = code
    ? and(eq(bookings.customerEmail, email), eq(bookings.code, code))
    : eq(bookings.customerEmail, email);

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
    .where(where)
    .orderBy(desc(bookings.date))
    .limit(50);

  return NextResponse.json({ trips: rows });
}
