"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import {
  db,
  addOns,
  blackouts,
  boats,
  bookings,
  marinas,
} from "@/db";
import { destroySession, getSession, type Session } from "@/lib/auth";
import { BookingError, createBooking } from "@/lib/booking";

async function requireSession(): Promise<Session> {
  const session = await getSession();
  if (!session) redirect("/login");
  return session;
}

function requireManager(session: Session) {
  if (session.role === "staff") {
    throw new Error("Only owners and managers can do that.");
  }
}

function refresh() {
  revalidatePath("/dashboard", "layout");
}

export async function logout() {
  await destroySession();
  redirect("/login");
}

// ---------------- Bookings ----------------

type BookingAction =
  | "confirm"
  | "check_in"
  | "check_out"
  | "cancel"
  | "no_show"
  | "mark_paid";

export async function bookingAction(bookingId: number, action: BookingAction) {
  const session = await requireSession();
  const [b] = await db.select().from(bookings).where(eq(bookings.id, bookingId));
  if (!b || b.marinaId !== session.marinaId) throw new Error("Booking not found.");

  const patch: Partial<typeof bookings.$inferInsert> = {};
  switch (action) {
    case "confirm":
      if (b.status !== "pending") return;
      patch.status = "confirmed";
      break;
    case "check_in":
      if (!["pending", "confirmed"].includes(b.status)) return;
      patch.status = "checked_in";
      patch.checkInAt = new Date();
      if (!b.waiverSignedAt) patch.waiverSignedAt = new Date();
      break;
    case "check_out":
      if (b.status !== "checked_in") return;
      patch.status = "completed";
      patch.checkOutAt = new Date();
      break;
    case "cancel":
      if (!["pending", "confirmed"].includes(b.status)) return;
      patch.status = "cancelled";
      if (b.paymentStatus === "paid") patch.paymentStatus = "refunded";
      break;
    case "no_show":
      if (!["pending", "confirmed"].includes(b.status)) return;
      patch.status = "no_show";
      break;
    case "mark_paid":
      if (b.paymentStatus !== "unpaid") return;
      patch.paymentStatus = "paid";
      patch.paymentRef = `manual_${Date.now()}`;
      break;
  }
  await db.update(bookings).set(patch).where(eq(bookings.id, bookingId));
  refresh();
}

export type ManualBookingState = { error?: string } | null;

export async function createManualBooking(
  _prev: ManualBookingState,
  formData: FormData
): Promise<ManualBookingState> {
  const session = await requireSession();
  const boatId = Number(formData.get("boatId"));

  const [boat] = await db.select().from(boats).where(eq(boats.id, boatId));
  if (!boat || boat.marinaId !== session.marinaId)
    return { error: "Boat not found." };

  let code: string;
  try {
    const { booking } = await createBooking({
      boatId,
      date: String(formData.get("date") ?? ""),
      slot: formData.get("slot") as "FULL" | "AM" | "PM",
      partySize: Number(formData.get("partySize") ?? 1),
      customerName: String(formData.get("customerName") ?? ""),
      customerEmail: String(formData.get("customerEmail") ?? ""),
      customerPhone: String(formData.get("customerPhone") ?? ""),
      notes: String(formData.get("notes") ?? ""),
      source: "manual",
      waiverAccepted: false,
      paymentStatus:
        formData.get("paymentStatus") === "paid" ? "paid" : "unpaid",
    });
    code = booking.code;
  } catch (e) {
    if (e instanceof BookingError) return { error: e.message };
    throw e;
  }
  refresh();
  redirect(`/dashboard/bookings?q=${code}`);
}

// ---------------- Fleet ----------------

export type BoatFormState = { error?: string } | null;

export async function upsertBoat(
  _prev: BoatFormState,
  formData: FormData
): Promise<BoatFormState> {
  const session = await requireSession();
  requireManager(session);

  const id = Number(formData.get("id")) || 0;
  const name = String(formData.get("name") ?? "").trim();
  const capacity = Number(formData.get("capacity"));
  const halfDay = Math.round(Number(formData.get("halfDayPrice")) * 100);
  const fullDay = Math.round(Number(formData.get("fullDayPrice")) * 100);

  if (!name) return { error: "Name is required." };
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > 30)
    return { error: "Capacity must be between 1 and 30." };
  if (!(halfDay > 0) || !(fullDay > 0))
    return { error: "Prices must be positive numbers." };

  const values = {
    marinaId: session.marinaId,
    name,
    type: String(formData.get("type")) as typeof boats.$inferSelect.type,
    capacity,
    horsepower: Number(formData.get("horsepower")) || 0,
    description: String(formData.get("description") ?? "").trim(),
    photos: String(formData.get("photos") ?? "")
      .split("\n")
      .map((s) => s.trim())
      .filter((s) => /^https?:\/\//.test(s)),
    amenities: String(formData.get("amenities") ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
    restrictions: String(formData.get("restrictions") ?? "").trim(),
    halfDayPriceCents: halfDay,
    fullDayPriceCents: fullDay,
    status: String(formData.get("status")) as typeof boats.$inferSelect.status,
  };

  if (id) {
    await db
      .update(boats)
      .set(values)
      .where(and(eq(boats.id, id), eq(boats.marinaId, session.marinaId)));
  } else {
    await db.insert(boats).values(values);
  }
  refresh();
  redirect("/dashboard/fleet");
}

export async function addBlackout(formData: FormData) {
  const session = await requireSession();
  requireManager(session);
  const boatId = Number(formData.get("boatId"));
  const [boat] = await db.select().from(boats).where(eq(boats.id, boatId));
  if (!boat || boat.marinaId !== session.marinaId) throw new Error("Boat not found.");

  const startDate = String(formData.get("startDate") ?? "");
  const endDate = String(formData.get("endDate") ?? "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate) || !/^\d{4}-\d{2}-\d{2}$/.test(endDate) || endDate < startDate)
    throw new Error("Invalid date range.");

  await db.insert(blackouts).values({
    boatId,
    startDate,
    endDate,
    reason: String(formData.get("reason") ?? "").trim(),
  });
  refresh();
}

export async function deleteBlackout(formData: FormData) {
  const session = await requireSession();
  requireManager(session);
  const id = Number(formData.get("id"));
  const [row] = await db
    .select({ id: blackouts.id, marinaId: boats.marinaId })
    .from(blackouts)
    .innerJoin(boats, eq(blackouts.boatId, boats.id))
    .where(eq(blackouts.id, id));
  if (!row || row.marinaId !== session.marinaId) throw new Error("Not found.");
  await db.delete(blackouts).where(eq(blackouts.id, id));
  refresh();
}

// ---------------- Add-ons ----------------

export async function createAddOn(formData: FormData) {
  const session = await requireSession();
  requireManager(session);
  const name = String(formData.get("name") ?? "").trim();
  const price = Math.round(Number(formData.get("price")) * 100);
  if (!name || !(price > 0)) throw new Error("Name and a positive price are required.");
  await db.insert(addOns).values({
    marinaId: session.marinaId,
    name,
    description: String(formData.get("description") ?? "").trim(),
    priceCents: price,
  });
  refresh();
}

export async function toggleAddOn(formData: FormData) {
  const session = await requireSession();
  requireManager(session);
  const id = Number(formData.get("id"));
  const [row] = await db.select().from(addOns).where(eq(addOns.id, id));
  if (!row || row.marinaId !== session.marinaId) throw new Error("Not found.");
  await db.update(addOns).set({ active: !row.active }).where(eq(addOns.id, id));
  refresh();
}

// ---------------- Marina settings ----------------

export async function updateMarinaSettings(formData: FormData) {
  const session = await requireSession();
  requireManager(session);

  const brandColor = String(formData.get("brandColor") ?? "");
  await db
    .update(marinas)
    .set({
      description: String(formData.get("description") ?? "").trim(),
      phone: String(formData.get("phone") ?? "").trim(),
      email: String(formData.get("email") ?? "").trim(),
      address: String(formData.get("address") ?? "").trim(),
      hours: String(formData.get("hours") ?? "").trim(),
      policies: String(formData.get("policies") ?? "").trim(),
      brandColor: /^#[0-9a-fA-F]{6}$/.test(brandColor)
        ? brandColor
        : undefined,
    })
    .where(eq(marinas.id, session.marinaId));
  refresh();
}
