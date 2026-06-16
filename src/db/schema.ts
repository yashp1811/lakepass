import {
  pgTable,
  serial,
  text,
  integer,
  real,
  timestamp,
  jsonb,
  boolean,
  unique,
} from "drizzle-orm/pg-core";

// ---------- Marinas ----------
export const marinas = pgTable("marinas", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  lake: text("lake").notNull(),
  city: text("city").notNull(),
  state: text("state").notNull(),
  description: text("description").notNull().default(""),
  phone: text("phone").notNull().default(""),
  email: text("email").notNull().default(""),
  address: text("address").notNull().default(""),
  hours: text("hours").notNull().default(""),
  policies: text("policies").notNull().default(""),
  brandColor: text("brand_color").notNull().default("#0e7490"),
  heroImage: text("hero_image").notNull().default(""),
  lat: real("lat").notNull().default(0),
  lng: real("lng").notNull().default(0),
  platformFeePct: integer("platform_fee_pct").notNull().default(10),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ---------- Consumers (mobile/web app accounts) ----------
// Sensitive identity fields (driver's license, insurance policy) are stored
// AES-256-GCM encrypted via src/lib/crypto.ts — never in plaintext.
export const consumers = pgTable("consumers", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  name: text("name").notNull(),
  phone: text("phone").notNull().default(""),
  dlNumberEnc: text("dl_number_enc").notNull().default(""),
  dlState: text("dl_state").notNull().default(""),
  dlExpiry: text("dl_expiry").notNull().default(""),
  insuranceProvider: text("insurance_provider").notNull().default(""),
  insurancePolicyEnc: text("insurance_policy_enc").notNull().default(""),
  emergencyName: text("emergency_name").notNull().default(""),
  emergencyPhone: text("emergency_phone").notNull().default(""),
  cardBrand: text("card_brand").notNull().default(""),
  cardLast4: text("card_last4").notNull().default(""),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ---------- Wishlist (saved boats) ----------
export const wishlist = pgTable(
  "wishlist",
  {
    id: serial("id").primaryKey(),
    consumerId: integer("consumer_id")
      .notNull()
      .references(() => consumers.id),
    boatId: integer("boat_id")
      .notNull()
      .references(() => boats.id),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [unique().on(t.consumerId, t.boatId)]
);

// ---------- Saved searches ----------
export const savedSearches = pgTable("saved_searches", {
  id: serial("id").primaryKey(),
  consumerId: integer("consumer_id")
    .notNull()
    .references(() => consumers.id),
  label: text("label").notNull(),
  query: text("query").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ---------- Marina staff users ----------
export const staffUsers = pgTable("staff_users", {
  id: serial("id").primaryKey(),
  marinaId: integer("marina_id")
    .notNull()
    .references(() => marinas.id),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: text("role", { enum: ["owner", "manager", "staff"] })
    .notNull()
    .default("staff"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ---------- Boats ----------
export const boats = pgTable("boats", {
  id: serial("id").primaryKey(),
  marinaId: integer("marina_id")
    .notNull()
    .references(() => marinas.id),
  name: text("name").notNull(),
  type: text("type", {
    enum: ["pontoon", "ski", "fishing", "deck", "jetski", "tritoon"],
  }).notNull(),
  capacity: integer("capacity").notNull(),
  description: text("description").notNull().default(""),
  photos: jsonb("photos").$type<string[]>().notNull().default([]),
  amenities: jsonb("amenities").$type<string[]>().notNull().default([]),
  restrictions: text("restrictions").notNull().default(""),
  horsepower: integer("horsepower").notNull().default(0),
  halfDayPriceCents: integer("half_day_price_cents").notNull(),
  fullDayPriceCents: integer("full_day_price_cents").notNull(),
  status: text("status", { enum: ["active", "maintenance", "inactive"] })
    .notNull()
    .default("active"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ---------- Add-ons (water sports gear, captain, fuel package, ...) ----------
export const addOns = pgTable("add_ons", {
  id: serial("id").primaryKey(),
  marinaId: integer("marina_id")
    .notNull()
    .references(() => marinas.id),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  priceCents: integer("price_cents").notNull(),
  active: boolean("active").notNull().default(true),
});

// ---------- Bookings ----------
// `date` is stored as YYYY-MM-DD (marina-local calendar day) and `slot` is
// FULL (whole day), AM (morning half) or PM (afternoon half). FULL conflicts
// with everything; AM/PM conflict with FULL and themselves.
export const bookings = pgTable("bookings", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  marinaId: integer("marina_id")
    .notNull()
    .references(() => marinas.id),
  boatId: integer("boat_id")
    .notNull()
    .references(() => boats.id),
  consumerId: integer("consumer_id").references(() => consumers.id),
  customerName: text("customer_name").notNull(),
  customerEmail: text("customer_email").notNull(),
  customerPhone: text("customer_phone").notNull().default(""),
  date: text("date").notNull(),
  slot: text("slot", { enum: ["FULL", "AM", "PM"] }).notNull(),
  partySize: integer("party_size").notNull().default(1),
  addOnsSnapshot: jsonb("add_ons_snapshot")
    .$type<{ name: string; priceCents: number }[]>()
    .notNull()
    .default([]),
  subtotalCents: integer("subtotal_cents").notNull(),
  addOnCents: integer("add_on_cents").notNull().default(0),
  feeCents: integer("fee_cents").notNull().default(0),
  totalCents: integer("total_cents").notNull(),
  status: text("status", {
    enum: [
      "pending",
      "confirmed",
      "checked_in",
      "completed",
      "cancelled",
      "no_show",
    ],
  })
    .notNull()
    .default("confirmed"),
  paymentStatus: text("payment_status", {
    enum: ["unpaid", "paid", "refunded"],
  })
    .notNull()
    .default("paid"),
  paymentRef: text("payment_ref").notNull().default(""),
  source: text("source", { enum: ["consumer", "widget", "manual"] })
    .notNull()
    .default("consumer"),
  waiverSignedAt: timestamp("waiver_signed_at"),
  checkInAt: timestamp("check_in_at"),
  checkOutAt: timestamp("check_out_at"),
  notes: text("notes").notNull().default(""),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ---------- Blackouts (maintenance windows / unavailability) ----------
export const blackouts = pgTable("blackouts", {
  id: serial("id").primaryKey(),
  boatId: integer("boat_id")
    .notNull()
    .references(() => boats.id),
  startDate: text("start_date").notNull(),
  endDate: text("end_date").notNull(),
  reason: text("reason").notNull().default(""),
});

// ---------- Reviews ----------
export const reviews = pgTable("reviews", {
  id: serial("id").primaryKey(),
  marinaId: integer("marina_id")
    .notNull()
    .references(() => marinas.id),
  boatId: integer("boat_id")
    .notNull()
    .references(() => boats.id),
  // Set when a review comes from a completed booking (one review per booking).
  bookingId: integer("booking_id").unique().references(() => bookings.id),
  customerName: text("customer_name").notNull(),
  rating: integer("rating").notNull(),
  comment: text("comment").notNull().default(""),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type Marina = typeof marinas.$inferSelect;
export type StaffUser = typeof staffUsers.$inferSelect;
export type Boat = typeof boats.$inferSelect;
export type AddOn = typeof addOns.$inferSelect;
export type Booking = typeof bookings.$inferSelect;
export type Blackout = typeof blackouts.$inferSelect;
export type Review = typeof reviews.$inferSelect;
export type Consumer = typeof consumers.$inferSelect;
export type WishlistItem = typeof wishlist.$inferSelect;
export type SavedSearch = typeof savedSearches.$inferSelect;
