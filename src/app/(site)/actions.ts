"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import {
  db,
  bookings,
  consumers,
  reviews,
  savedSearches,
  wishlist,
} from "@/db";
import { hashPassword } from "@/lib/password";
import { encryptField } from "@/lib/crypto";
import {
  authenticateConsumer,
  createConsumerSession,
  destroyConsumerSession,
  getConsumerSession,
} from "@/lib/consumer-auth";

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export type AuthState = { error?: string } | null;

// ---------------- Auth ----------------

export async function signup(
  _prev: AuthState,
  formData: FormData
): Promise<AuthState> {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").toLowerCase().trim();
  const password = String(formData.get("password") ?? "");
  const phone = String(formData.get("phone") ?? "").trim();

  if (!name) return { error: "Please enter your name." };
  if (!EMAIL_RE.test(email)) return { error: "Enter a valid email." };
  if (password.length < 8)
    return { error: "Password must be at least 8 characters." };

  const [existing] = await db
    .select({ id: consumers.id })
    .from(consumers)
    .where(eq(consumers.email, email));
  if (existing) return { error: "An account with that email already exists." };

  const [c] = await db
    .insert(consumers)
    .values({ name, email, phone, passwordHash: hashPassword(password) })
    .returning();
  await createConsumerSession(c);
  redirect("/account");
}

export async function login(
  _prev: AuthState,
  formData: FormData
): Promise<AuthState> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const c = await authenticateConsumer(email, password);
  if (!c) return { error: "Invalid email or password." };
  await createConsumerSession(c);
  redirect("/account");
}

export async function logout() {
  await destroyConsumerSession();
  redirect("/");
}

// ---------------- Profile ----------------

export async function updateProfile(formData: FormData) {
  const session = await getConsumerSession();
  if (!session) redirect("/account");

  const card = String(formData.get("cardNumber") ?? "").replace(/\s+/g, "");
  const patch: Partial<typeof consumers.$inferInsert> = {
    name: String(formData.get("name") ?? "").trim(),
    phone: String(formData.get("phone") ?? "").trim(),
    dlState: String(formData.get("dlState") ?? "").trim().toUpperCase().slice(0, 2),
    dlExpiry: String(formData.get("dlExpiry") ?? "").trim(),
    insuranceProvider: String(formData.get("insuranceProvider") ?? "").trim(),
    emergencyName: String(formData.get("emergencyName") ?? "").trim(),
    emergencyPhone: String(formData.get("emergencyPhone") ?? "").trim(),
  };

  // Sensitive fields encrypted at rest; only overwrite when a new value is sent.
  const dl = String(formData.get("dlNumber") ?? "").trim();
  if (dl && !dl.includes("•")) patch.dlNumberEnc = encryptField(dl);
  const policy = String(formData.get("insurancePolicy") ?? "").trim();
  if (policy && !policy.includes("•"))
    patch.insurancePolicyEnc = encryptField(policy);

  if (card && /^\d{12,19}$/.test(card)) {
    patch.cardLast4 = card.slice(-4);
    patch.cardBrand = card.startsWith("4")
      ? "Visa"
      : /^5[1-5]/.test(card)
        ? "Mastercard"
        : /^3[47]/.test(card)
          ? "Amex"
          : "Card";
  }

  await db
    .update(consumers)
    .set(patch)
    .where(eq(consumers.id, session.consumerId));
  revalidatePath("/account");
}

// ---------------- Wishlist ----------------

export async function toggleWishlist(formData: FormData) {
  const session = await getConsumerSession();
  const boatId = Number(formData.get("boatId"));
  const back = String(formData.get("back") ?? "/search");
  if (!session) redirect(`/account?next=${encodeURIComponent(back)}`);
  if (!Number.isInteger(boatId)) return;

  const [existing] = await db
    .select({ id: wishlist.id })
    .from(wishlist)
    .where(
      and(
        eq(wishlist.consumerId, session.consumerId),
        eq(wishlist.boatId, boatId)
      )
    );
  if (existing) {
    await db.delete(wishlist).where(eq(wishlist.id, existing.id));
  } else {
    await db
      .insert(wishlist)
      .values({ consumerId: session.consumerId, boatId })
      .onConflictDoNothing();
  }
  revalidatePath(back);
  revalidatePath("/wishlist");
}

// ---------------- Saved searches ----------------

export async function saveSearch(formData: FormData) {
  const session = await getConsumerSession();
  const query = String(formData.get("query") ?? "");
  const label = String(formData.get("label") ?? "").trim() || "Saved search";
  if (!session) redirect(`/account?next=${encodeURIComponent("/search?" + query)}`);
  await db
    .insert(savedSearches)
    .values({ consumerId: session.consumerId, label, query });
  revalidatePath("/search");
  revalidatePath("/account");
}

export async function deleteSavedSearch(formData: FormData) {
  const session = await getConsumerSession();
  if (!session) return;
  const id = Number(formData.get("id"));
  await db
    .delete(savedSearches)
    .where(
      and(eq(savedSearches.id, id), eq(savedSearches.consumerId, session.consumerId))
    );
  revalidatePath("/account");
}

// ---------------- Reviews ----------------

export async function submitReview(formData: FormData) {
  const code = String(formData.get("code") ?? "").toUpperCase().trim();
  const rating = Math.max(1, Math.min(5, Number(formData.get("rating"))));
  const comment = String(formData.get("comment") ?? "").trim().slice(0, 600);

  const [booking] = await db
    .select()
    .from(bookings)
    .where(eq(bookings.code, code));
  if (!booking || booking.status !== "completed") return;

  // One review per booking (bookingId is unique).
  await db
    .insert(reviews)
    .values({
      marinaId: booking.marinaId,
      boatId: booking.boatId,
      bookingId: booking.id,
      customerName: booking.customerName,
      rating,
      comment,
    })
    .onConflictDoNothing();
  revalidatePath(`/ticket/${code}`);
  revalidatePath("/trips");
}
