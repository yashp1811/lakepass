import { and, eq, gte, inArray, lte } from "drizzle-orm";
import { db, blackouts, bookings, type Booking } from "@/db";

export type Slot = "FULL" | "AM" | "PM";

// Statuses that occupy a slot. Cancelled and no-show bookings free the boat.
export const OCCUPYING_STATUSES = [
  "pending",
  "confirmed",
  "checked_in",
  "completed",
] as const;

export type DayAvailability = { FULL: boolean; AM: boolean; PM: boolean };

export function slotConflicts(a: Slot, b: Slot): boolean {
  return a === "FULL" || b === "FULL" || a === b;
}

export function availabilityFromTaken(takenSlots: Slot[]): DayAvailability {
  return {
    FULL: takenSlots.length === 0,
    AM: !takenSlots.some((s) => slotConflicts(s, "AM")),
    PM: !takenSlots.some((s) => slotConflicts(s, "PM")),
  };
}

/**
 * Availability for one boat across a date range (inclusive, ISO dates).
 * Returns a map of date -> slot availability. Dates under a blackout or for a
 * non-active boat should be filtered by the caller via `blocked`.
 */
export async function getBoatAvailability(
  boatId: number,
  startDate: string,
  endDate: string
): Promise<{
  days: Record<string, DayAvailability>;
  blockedDates: Set<string>;
}> {
  const [rows, blocks] = await Promise.all([
    db
      .select()
      .from(bookings)
      .where(
        and(
          eq(bookings.boatId, boatId),
          gte(bookings.date, startDate),
          lte(bookings.date, endDate),
          inArray(bookings.status, [...OCCUPYING_STATUSES])
        )
      ),
    db
      .select()
      .from(blackouts)
      .where(
        and(
          eq(blackouts.boatId, boatId),
          lte(blackouts.startDate, endDate),
          gte(blackouts.endDate, startDate)
        )
      ),
  ]);

  const takenByDate = new Map<string, Slot[]>();
  for (const b of rows as Booking[]) {
    const list = takenByDate.get(b.date) ?? [];
    list.push(b.slot as Slot);
    takenByDate.set(b.date, list);
  }

  const blockedDates = new Set<string>();
  for (const block of blocks) {
    let d = new Date(block.startDate + "T00:00:00");
    const end = new Date(block.endDate + "T00:00:00");
    while (d <= end) {
      blockedDates.add(d.toISOString().slice(0, 10));
      d = new Date(d.getTime() + 86400000);
    }
  }

  const days: Record<string, DayAvailability> = {};
  let d = new Date(startDate + "T00:00:00");
  const end = new Date(endDate + "T00:00:00");
  while (d <= end) {
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    if (blockedDates.has(iso)) {
      days[iso] = { FULL: false, AM: false, PM: false };
    } else {
      days[iso] = availabilityFromTaken(takenByDate.get(iso) ?? []);
    }
    d = new Date(d.getTime() + 86400000);
  }

  return { days, blockedDates };
}

/** True if the given slot on the given date is bookable for the boat. */
export async function isSlotAvailable(
  boatId: number,
  date: string,
  slot: Slot
): Promise<boolean> {
  const { days } = await getBoatAvailability(boatId, date, date);
  return days[date]?.[slot] ?? false;
}
