import { and, eq, inArray } from "drizzle-orm";
import { db, addOns, boats, bookings, marinas } from "@/db";
import {
  OCCUPYING_STATUSES,
  slotConflicts,
  type Slot,
} from "@/lib/availability";

export class BookingError extends Error {}

const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export function generateBookingCode(): string {
  let s = "";
  for (let i = 0; i < 6; i++) {
    s += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  }
  return `LP-${s}`;
}

export type CreateBookingInput = {
  boatId: number;
  date: string; // YYYY-MM-DD
  slot: Slot;
  partySize: number;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  addOnIds?: number[];
  source: "consumer" | "widget" | "manual";
  waiverAccepted?: boolean;
  notes?: string;
  /** Set when a logged-in consumer books — links the trip to their account. */
  consumerId?: number;
  /** Manual dashboard bookings can be recorded as unpaid (pay at dock). */
  paymentStatus?: "paid" | "unpaid";
};

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Creates a booking with server-side pricing and conflict detection.
 * All pricing is recomputed from the database — client-supplied totals are
 * never trusted.
 */
export async function createBooking(input: CreateBookingInput) {
  const {
    boatId,
    date,
    slot,
    partySize,
    customerName,
    customerEmail,
    source,
  } = input;

  if (!ISO_DATE.test(date)) throw new BookingError("Invalid date.");
  if (!["FULL", "AM", "PM"].includes(slot)) throw new BookingError("Invalid time slot.");
  if (!customerName?.trim()) throw new BookingError("Name is required.");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(customerEmail ?? ""))
    throw new BookingError("A valid email is required.");

  const today = new Date();
  const todayIso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  if (source !== "manual" && date < todayIso)
    throw new BookingError("That date is in the past.");

  const [boat] = await db.select().from(boats).where(eq(boats.id, boatId));
  if (!boat) throw new BookingError("Boat not found.");
  if (boat.status !== "active")
    throw new BookingError("This boat is not currently bookable.");
  if (partySize < 1 || partySize > boat.capacity)
    throw new BookingError(
      `Party size must be between 1 and ${boat.capacity} for this boat.`
    );

  const [marina] = await db
    .select()
    .from(marinas)
    .where(eq(marinas.id, boat.marinaId));
  if (!marina) throw new BookingError("Marina not found.");

  // Resolve add-ons against this marina only and snapshot name + price.
  let addOnRows: { name: string; priceCents: number }[] = [];
  const wantedAddOnIds = (input.addOnIds ?? []).filter((n) => Number.isInteger(n));
  if (wantedAddOnIds.length > 0) {
    const rows = await db
      .select()
      .from(addOns)
      .where(
        and(
          inArray(addOns.id, wantedAddOnIds),
          eq(addOns.marinaId, marina.id),
          eq(addOns.active, true)
        )
      );
    addOnRows = rows.map((r) => ({ name: r.name, priceCents: r.priceCents }));
  }

  const subtotalCents =
    slot === "FULL" ? boat.fullDayPriceCents : boat.halfDayPriceCents;
  const addOnCents = addOnRows.reduce((s, a) => s + a.priceCents, 0);
  const totalCents = subtotalCents + addOnCents;
  const feeCents = Math.round((subtotalCents * marina.platformFeePct) / 100);

  // Conflict check + insert inside one transaction.
  const created = await db.transaction(async (tx) => {
    const existing = await tx
      .select({ slot: bookings.slot })
      .from(bookings)
      .where(
        and(
          eq(bookings.boatId, boatId),
          eq(bookings.date, date),
          inArray(bookings.status, [...OCCUPYING_STATUSES])
        )
      );
    const conflict = existing.some((b) => slotConflicts(b.slot as Slot, slot));
    if (conflict)
      throw new BookingError(
        "That slot was just booked by someone else. Pick another time."
      );

    const [row] = await tx
      .insert(bookings)
      .values({
        code: generateBookingCode(),
        marinaId: marina.id,
        boatId,
        consumerId: input.consumerId ?? null,
        customerName: customerName.trim(),
        customerEmail: customerEmail.toLowerCase().trim(),
        customerPhone: input.customerPhone?.trim() ?? "",
        date,
        slot,
        partySize,
        addOnsSnapshot: addOnRows,
        subtotalCents,
        addOnCents,
        feeCents,
        totalCents,
        status: "confirmed",
        paymentStatus: input.paymentStatus ?? "paid",
        paymentRef:
          (input.paymentStatus ?? "paid") === "paid"
            ? `pi_demo_${Math.random().toString(36).slice(2, 12)}`
            : "",
        source,
        waiverSignedAt: input.waiverAccepted ? new Date() : null,
        notes: input.notes ?? "",
      })
      .returning();
    return row;
  });

  return { booking: created, boat, marina };
}
