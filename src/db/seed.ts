/**
 * Seed script — wipes and repopulates the database with demo data for the
 * 4 launch marinas (Table Rock Lake, MO + Lake Murray, OK).
 *
 * Run:  npm run db:push && npm run db:seed
 */
import { inArray } from "drizzle-orm";
import { db } from "./index";
import {
  marinas,
  staffUsers,
  boats,
  addOns,
  bookings,
  blackouts,
  reviews,
  consumers,
  wishlist,
  savedSearches,
} from "./schema";
import { hashPassword } from "../lib/password";
import { encryptField } from "../lib/crypto";

const img = (id: string) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1400&q=70`;

// Every image below was visually verified to show the right subject.
const PHOTOS = {
  aerialBoat: img("photo-1528154291023-a6525fabe5b4"), // yacht from above
  turquoise: img("photo-1504681869696-d977211a5f4c"), // turquoise bay aerial
  pontoon: img("photo-1535024966840-e7424dc2635b"), // motor boat along forest shore
  speedboat: img("photo-1605281317010-fe5ffe798166"), // cruiser speeding on blue water
  whiteBoat: img("photo-1500514966906-fe245eea9344"), // boat at sandy shore aerial
  sailSunset: img("photo-1540946485063-a40da27545f8"), // sailboat on open water
  oceanAerial: img("photo-1504681869696-d977211a5f4c"), // turquoise bay aerial
  yacht: img("photo-1567899378494-47b22a2ae96a"), // luxury yacht near treeline
  jetski: img("photo-1561751788-85fcb8b78413"), // jet ski carving a wake (aerial)
  fishing: img("photo-1493787039806-2edcbe808750"), // angler casting, mountain lake
  wakeboard: img("photo-1593351415075-3bac9f45c877"), // ski boat towing at sunset
  lakeDock: img("photo-1439066615861-d1af74d74000"), // wooden dock on calm lake
  lakeBoat: img("photo-1542856391-010fb87dcfed"), // canoe on alpine lake
  beach: img("photo-1507525428034-b723cf961d3e"), // beach sunset
  cove: img("photo-1517176118179-65244903d13c"), // paddleboarders on mountain lake
  surf: img("photo-1605281317010-fe5ffe798166"), // cruiser speeding
  kayak: img("photo-1517176118179-65244903d13c"), // paddleboarders
  marina2: img("photo-1528154291023-a6525fabe5b4"), // yacht from above
  harbor: img("photo-1569263979104-865ab7cd8d13"), // large yacht
};

function iso(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function daysFromToday(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return iso(d);
}

// Deterministic PRNG so reseeding produces stable demo data.
let rngState = 42;
function rand(): number {
  rngState = (rngState * 1103515245 + 12345) % 2147483648;
  return rngState / 2147483648;
}
function pick<T>(arr: T[]): T {
  return arr[Math.floor(rand() * arr.length)];
}

const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const usedCodes = new Set<string>();
function code(): string {
  let c = "";
  do {
    c = "LP-" + Array.from({ length: 6 }, () => CODE_ALPHABET[Math.floor(rand() * CODE_ALPHABET.length)]).join("");
  } while (usedCodes.has(c));
  usedCodes.add(c);
  return c;
}

async function main() {
  console.log("Clearing existing data...");
  await db.delete(wishlist);
  await db.delete(savedSearches);
  await db.delete(reviews);
  await db.delete(bookings);
  await db.delete(blackouts);
  await db.delete(addOns);
  await db.delete(boats);
  await db.delete(staffUsers);
  await db.delete(consumers);
  await db.delete(marinas);

  console.log("Seeding marinas...");
  const marinaRows = await db
    .insert(marinas)
    .values([
      {
        slug: "eagle-cove",
        name: "Eagle Cove Marina",
        lake: "Table Rock Lake",
        city: "Branson West",
        state: "MO",
        description:
          "Family-owned marina on the quiet north shore of Table Rock Lake. Pontoons, ski boats and jet skis with full-service docks and a ship store.",
        phone: "(417) 555-0142",
        email: "hello@eaglecovemarina.demo",
        address: "5305 Lakeshore Dr, Branson West, MO 65737",
        hours: "Open 7 days · 8am–6pm (Memorial Day–Labor Day)",
        policies: "48-hour free cancellation. $300 refundable damage hold. Drivers must hold a valid license; boater safety card required for under-18 operators.",
        brandColor: "#0e7490",
        heroImage: PHOTOS.lakeDock,
        lat: 36.642,
        lng: -93.443,
        platformFeePct: 10,
      },
      {
        slug: "kimberling-boat-co",
        name: "Kimberling City Boat Co.",
        lake: "Table Rock Lake",
        city: "Kimberling City",
        state: "MO",
        description:
          "Premium fleet in the heart of Kimberling City. Tritoons and wake boats kept showroom-clean, two minutes from the bridge.",
        phone: "(417) 555-0177",
        email: "rentals@kimberlingboatco.demo",
        address: "12 Marina Way, Kimberling City, MO 65686",
        hours: "Open 7 days · 7am–7pm in season",
        policies: "72-hour cancellation for full refund. Security deposit hold on luxury tritoons. Wake surfing only in approved zones.",
        brandColor: "#b45309",
        heroImage: PHOTOS.marina2,
        lat: 36.633,
        lng: -93.417,
        platformFeePct: 10,
      },
      {
        slug: "lake-murray-adventures",
        name: "Lake Murray Adventures",
        lake: "Lake Murray",
        city: "Ardmore",
        state: "OK",
        description:
          "Oklahoma's friendliest rental dock inside Lake Murray State Park. Fishing boats, pontoons and gear for the whole crew.",
        phone: "(580) 555-0123",
        email: "crew@lakemurrayadventures.demo",
        address: "Lake Murray State Park, Ardmore, OK 73401",
        hours: "Open daily · 8am–8pm (Apr–Oct)",
        policies: "Free cancellation up to 24 hours before. Oklahoma fishing license required for fishing rentals. No glass on board.",
        brandColor: "#15803d",
        heroImage: PHOTOS.lakeBoat,
        lat: 34.078,
        lng: -97.072,
        platformFeePct: 10,
      },
      {
        slug: "tipps-point",
        name: "Tipps Point Rentals",
        lake: "Lake Murray",
        city: "Overbrook",
        state: "OK",
        description:
          "Jet skis, deck boats and sunset cruises from Tipps Point. Walk-ups welcome, reservations recommended on weekends.",
        phone: "(580) 555-0188",
        email: "fun@tippspoint.demo",
        address: "8 Tipps Point Rd, Overbrook, OK 73453",
        hours: "Fri–Sun 9am–7pm · weekdays by reservation",
        policies: "Walk-ups welcome. 24-hour cancellation policy. Sunset cruises must return 30 minutes before dark.",
        brandColor: "#7c3aed",
        heroImage: PHOTOS.cove,
        lat: 34.052,
        lng: -97.041,
        platformFeePct: 10,
      },
    ])
    .returning();

  const [eagle, kimberling, murray, tipps] = marinaRows;

  console.log("Seeding staff accounts (password: lakepass123)...");
  await db.insert(staffUsers).values([
    { marinaId: eagle.id, name: "Dana Whitfield", email: "owner@eaglecove.demo", passwordHash: hashPassword("lakepass123"), role: "owner" },
    { marinaId: eagle.id, name: "Marcus Lee", email: "manager@eaglecove.demo", passwordHash: hashPassword("lakepass123"), role: "manager" },
    { marinaId: eagle.id, name: "Tia Gomez", email: "dock@eaglecove.demo", passwordHash: hashPassword("lakepass123"), role: "staff" },
    { marinaId: kimberling.id, name: "Ray Kimber", email: "owner@kimberling.demo", passwordHash: hashPassword("lakepass123"), role: "owner" },
    { marinaId: murray.id, name: "Josie Park", email: "owner@lakemurray.demo", passwordHash: hashPassword("lakepass123"), role: "owner" },
    { marinaId: tipps.id, name: "Sam Tipps", email: "owner@tippspoint.demo", passwordHash: hashPassword("lakepass123"), role: "owner" },
  ]);

  console.log("Seeding boats...");
  const boatRows = await db
    .insert(boats)
    .values([
      // ---- Eagle Cove (Table Rock Lake) ----
      {
        marinaId: eagle.id, name: "Sun Chaser 24", type: "pontoon", capacity: 12, horsepower: 150,
        description: "Our most popular pontoon. Shaded Bimini top, premium sound system and plenty of room for the whole crew. Great for coves and slow cruises.",
        photos: [PHOTOS.pontoon, PHOTOS.lakeDock, PHOTOS.turquoise],
        amenities: ["Bimini top", "Bluetooth stereo", "Cooler", "Swim ladder", "Life jackets included"],
        restrictions: "Boating license or completed safety quiz required. No towing tubes with more than 2 riders.",
        halfDayPriceCents: 22500, fullDayPriceCents: 37500,
      },
      {
        marinaId: eagle.id, name: "Eagle One Ski", type: "ski", capacity: 8, horsepower: 320,
        description: "Inboard ski boat with a wake tower, perfect for waterskiing and wakeboarding. Includes ski rope and 2 boards.",
        photos: [PHOTOS.speedboat, PHOTOS.wakeboard, PHOTOS.aerialBoat],
        amenities: ["Wake tower", "Ski rope", "2 wakeboards", "Bluetooth stereo", "GPS speed control"],
        restrictions: "Drivers must be 21+ with prior towing experience.",
        halfDayPriceCents: 32500, fullDayPriceCents: 52500,
      },
      {
        marinaId: eagle.id, name: "Bass Hunter 18", type: "fishing", capacity: 4, horsepower: 90,
        description: "Aluminum fishing rig with trolling motor, fish finder and rod holders. Table Rock bass won't know what hit them.",
        photos: [PHOTOS.fishing, PHOTOS.lakeBoat],
        amenities: ["Trolling motor", "Fish finder", "Live well", "Rod holders"],
        restrictions: "Fishing license required (not included).",
        halfDayPriceCents: 14500, fullDayPriceCents: 24500,
      },
      {
        marinaId: eagle.id, name: "Wave Rider GTX", type: "jetski", capacity: 3, horsepower: 130,
        description: "Late-model 3-seater jet ski. Stable, fast and beginner friendly with learner mode.",
        photos: [PHOTOS.jetski, PHOTOS.turquoise],
        amenities: ["Learner mode", "Storage compartment", "Life jackets included"],
        restrictions: "Riders must be 16+ to drive. Boater education card required under 18.",
        halfDayPriceCents: 17500, fullDayPriceCents: 27500,
      },
      // ---- Kimberling City Boat Co. (Table Rock Lake) ----
      {
        marinaId: kimberling.id, name: "Regency LX 250", type: "tritoon", capacity: 14, horsepower: 250,
        description: "Luxury tritoon with plush wraparound seating, twin coolers and a 250hp motor that still gets up and goes.",
        photos: [PHOTOS.yacht, PHOTOS.pontoon, PHOTOS.whiteBoat],
        amenities: ["Luxury seating", "Twin coolers", "Bimini top", "Premium audio", "USB charging"],
        restrictions: "25 and older to drive. Security deposit hold applies.",
        halfDayPriceCents: 34500, fullDayPriceCents: 56500,
      },
      {
        marinaId: kimberling.id, name: "Supra Launch 22", type: "ski", capacity: 10, horsepower: 400,
        description: "Tournament wake boat with ballast system and surf-ready wake. The best wave on Table Rock.",
        photos: [PHOTOS.wakeboard, PHOTOS.speedboat],
        amenities: ["Surf ballast", "Wake tower", "Board racks", "Heated driver seat"],
        restrictions: "Wake surfing only in approved zones. Drivers 25+.",
        halfDayPriceCents: 39500, fullDayPriceCents: 64500,
      },
      {
        marinaId: kimberling.id, name: "Bayliner Deck 21", type: "deck", capacity: 9, horsepower: 200,
        description: "Versatile deck boat — comfortable enough for cruising, sporty enough for tubing.",
        photos: [PHOTOS.whiteBoat, PHOTOS.aerialBoat],
        amenities: ["Ski tow pylon", "Bimini top", "Cooler", "Swim platform"],
        restrictions: "",
        halfDayPriceCents: 24500, fullDayPriceCents: 39500,
      },
      {
        marinaId: kimberling.id, name: "Sea-Doo Spark Duo", type: "jetski", capacity: 2, horsepower: 90,
        description: "Playful 2-seater Spark. Light, nimble and the cheapest way to get on the water fast.",
        photos: [PHOTOS.jetski, PHOTOS.surf],
        amenities: ["Learner mode", "Life jackets included"],
        restrictions: "Riders must be 16+ to drive.",
        halfDayPriceCents: 13500, fullDayPriceCents: 21500,
      },
      // ---- Lake Murray Adventures (Lake Murray) ----
      {
        marinaId: murray.id, name: "Party Barge 26", type: "pontoon", capacity: 15, horsepower: 175,
        description: "The biggest pontoon on Lake Murray. Dual Biminis, slide-ready swim deck and a sound system that carries the cove.",
        photos: [PHOTOS.pontoon, PHOTOS.cove, PHOTOS.beach],
        amenities: ["Dual Bimini tops", "Premium audio", "Swim deck", "Cooler", "Grill mount"],
        restrictions: "No glass containers on board.",
        halfDayPriceCents: 26500, fullDayPriceCents: 42500,
      },
      {
        marinaId: murray.id, name: "Murray Angler 17", type: "fishing", capacity: 4, horsepower: 75,
        description: "No-frills fishing workhorse with trolling motor and sonar. Crappie beds marked on the GPS.",
        photos: [PHOTOS.fishing, PHOTOS.kayak],
        amenities: ["Trolling motor", "Sonar/GPS", "Live well", "Rod holders"],
        restrictions: "Oklahoma fishing license required.",
        halfDayPriceCents: 12500, fullDayPriceCents: 19500,
      },
      {
        marinaId: murray.id, name: "Sunset Cruiser 22", type: "deck", capacity: 10, horsepower: 220,
        description: "Smooth-riding deck boat made for golden hour. Bring the speaker, we'll bring the sunset.",
        photos: [PHOTOS.sailSunset, PHOTOS.whiteBoat],
        amenities: ["Bimini top", "Bluetooth stereo", "Swim ladder", "LED lighting"],
        restrictions: "Must return 30 minutes before dark.",
        halfDayPriceCents: 21500, fullDayPriceCents: 34500,
      },
      {
        marinaId: murray.id, name: "Wave Jumper 2-up", type: "jetski", capacity: 2, horsepower: 110,
        description: "Quick 2-seater jet ski with reverse and brake assist. Lake Murray's clear water from the best seat in the house.",
        photos: [PHOTOS.jetski, PHOTOS.oceanAerial],
        amenities: ["Brake assist", "Reverse", "Life jackets included"],
        restrictions: "Riders must be 16+ to drive.",
        halfDayPriceCents: 14500, fullDayPriceCents: 23500,
      },
      // ---- Tipps Point (Lake Murray) ----
      {
        marinaId: tipps.id, name: "Tipps Tritoon 25", type: "tritoon", capacity: 13, horsepower: 225,
        description: "Top-of-the-line tritoon with lounge seating and a changing room. Weekend favorite — book early.",
        photos: [PHOTOS.harbor, PHOTOS.pontoon],
        amenities: ["Changing room", "Lounge seating", "Bimini top", "Premium audio"],
        restrictions: "Drivers 21+.",
        halfDayPriceCents: 29500, fullDayPriceCents: 47500,
      },
      {
        marinaId: tipps.id, name: "Striper Pro 19", type: "fishing", capacity: 5, horsepower: 115,
        description: "Center-console striper boat rigged with downriggers and a big live well.",
        photos: [PHOTOS.fishing, PHOTOS.lakeBoat],
        amenities: ["Downriggers", "Large live well", "Fish finder", "Rod holders"],
        restrictions: "Oklahoma fishing license required.",
        halfDayPriceCents: 15500, fullDayPriceCents: 25500,
      },
      {
        marinaId: tipps.id, name: "Point Breaker Ski", type: "ski", capacity: 7, horsepower: 280,
        description: "Classic direct-drive ski boat. Glass-flat wake at 34 mph, the slalom skier's pick.",
        photos: [PHOTOS.speedboat, PHOTOS.wakeboard],
        amenities: ["Slalom course access", "Ski rope", "Spotter mirror"],
        restrictions: "Drivers 21+ with towing experience.",
        halfDayPriceCents: 27500, fullDayPriceCents: 44500,
      },
    ])
    .returning();

  console.log("Seeding add-ons...");
  const addOnRows = await db
    .insert(addOns)
    .values(
      marinaRows.flatMap((m) => [
        { marinaId: m.id, name: "Water sports package", description: "Tube, tow rope, 2 extra life vests and a dry bag.", priceCents: 4500 },
        { marinaId: m.id, name: "Licensed captain", description: "A USCG-licensed captain drives so everyone can relax.", priceCents: 15000 },
        { marinaId: m.id, name: "Fuel package", description: "Prepaid fuel — skip the fuel dock line at return.", priceCents: 6000 },
        { marinaId: m.id, name: "Cooler with ice", description: "48-quart cooler, two bags of ice, bottled water for 8.", priceCents: 1500 },
      ])
    )
    .returning();

  console.log("Seeding blackout (maintenance window)...");
  await db.insert(blackouts).values({
    boatId: boatRows[1].id, // Eagle One Ski
    startDate: daysFromToday(5),
    endDate: daysFromToday(7),
    reason: "Engine 100-hour service",
  });

  console.log("Seeding consumer accounts (password: lakepass123)...");
  const consumerRows = await db
    .insert(consumers)
    .values([
      {
        name: "Alex Rivera",
        email: "demo@lakepass.app",
        passwordHash: hashPassword("lakepass123"),
        phone: "(555) 0102-3456",
        dlNumberEnc: encryptField("D4821007"),
        dlState: "MO",
        dlExpiry: "2029-08",
        insuranceProvider: "Progressive",
        insurancePolicyEnc: encryptField("PRG-99182734"),
        emergencyName: "Jamie Rivera",
        emergencyPhone: "(555) 0102-7788",
        cardBrand: "Visa",
        cardLast4: "4242",
      },
      {
        name: "Taylor Brooks",
        email: "taylor@lakepass.app",
        passwordHash: hashPassword("lakepass123"),
        phone: "(555) 0144-1212",
        cardBrand: "Mastercard",
        cardLast4: "4444",
      },
    ])
    .returning();
  const demoConsumer = consumerRows[0];

  // Demo consumer's saved searches.
  await db.insert(savedSearches).values([
    { consumerId: demoConsumer.id, label: "Pontoon · Table Rock Lake", query: "lake=Table+Rock+Lake&type=pontoon&sort=rating" },
    { consumerId: demoConsumer.id, label: "8+ guests · under $400", query: "guests=8&maxPrice=400&sort=price_low" },
  ]);

  console.log("Seeding bookings & reviews...");
  const firstNames = ["Jordan", "Casey", "Riley", "Alex", "Morgan", "Taylor", "Jamie", "Drew", "Sam", "Quinn", "Avery", "Parker", "Reese", "Skyler", "Logan", "Harper"];
  const lastNames = ["Smith", "Nguyen", "Garcia", "Johnson", "Patel", "Brooks", "Miller", "Davis", "Lopez", "Walker", "Hayes", "Turner", "Reed", "Cole"];
  const comments = [
    "Boat was spotless and check-in took five minutes. Will be back!",
    "Crew loved it. The cooler add-on was clutch.",
    "Easy booking, friendly dock staff, perfect day on the water.",
    "Great boat, though pickup was a little slow on a busy Saturday.",
    "Best rental experience we've had on the lake. QR check-in is slick.",
    "Kids had a blast tubing. Staff walked us through everything.",
    "Smooth from booking to return. Five stars.",
    "Good value for the full day. Would rent the same boat again.",
  ];

  const slots: ("FULL" | "AM" | "PM")[] = ["FULL", "FULL", "FULL", "AM", "PM"];
  const bookingValues: (typeof bookings.$inferInsert)[] = [];
  const reviewValues: (typeof reviews.$inferInsert)[] = [];
  let demoCompleted = 0; // ensure the demo consumer has a few reviewable trips

  // taken[boatId][date] = slots already used (mirror production conflict rules)
  const taken = new Map<number, Map<string, ("FULL" | "AM" | "PM")[]>>();
  const conflicts = (a: string, b: string) => a === "FULL" || b === "FULL" || a === b;

  for (let dayOffset = -60; dayOffset <= 14; dayOffset++) {
    const date = daysFromToday(dayOffset);
    const dow = new Date(date + "T00:00:00").getDay();
    const isWeekend = dow === 0 || dow === 6;
    // Busier on weekends and near today.
    const demand = (isWeekend ? 0.55 : 0.22) * (dayOffset > -30 ? 1.15 : 0.85);

    for (const boat of boatRows) {
      if (rand() > demand) continue;
      const slot = pick(slots);
      const byDate =
        taken.get(boat.id) ?? new Map<string, ("FULL" | "AM" | "PM")[]>();
      const used = byDate.get(date) ?? [];
      if (used.some((s) => conflicts(s, slot))) continue;
      used.push(slot);
      byDate.set(date, used);
      taken.set(boat.id, byDate);

      const first = pick(firstNames);
      const last = pick(lastNames);
      const name = `${first} ${last}`;
      const email = `${first.toLowerCase()}.${last.toLowerCase()}@example.com`;
      const marina = marinaRows.find((m) => m.id === boat.marinaId)!;
      const myAddOns = addOnRows.filter((a) => a.marinaId === marina.id && rand() < 0.3);
      const subtotal = slot === "FULL" ? boat.fullDayPriceCents : boat.halfDayPriceCents;
      const addOnCents = myAddOns.reduce((s, a) => s + a.priceCents, 0);

      let status: typeof bookings.$inferInsert.status;
      if (dayOffset < 0) {
        const r = rand();
        status = r < 0.86 ? "completed" : r < 0.93 ? "cancelled" : "no_show";
      } else if (dayOffset === 0) {
        status = rand() < 0.5 ? "checked_in" : "confirmed";
      } else {
        status = rand() < 0.85 ? "confirmed" : "pending";
      }

      const createdAt = new Date();
      createdAt.setDate(createdAt.getDate() + dayOffset - Math.floor(rand() * 14) - 1);
      const source = pick(["consumer", "consumer", "widget", "manual"] as const);
      const slotStartHour = slot === "PM" ? 13 : 9;
      const slotEndHour = slot === "AM" ? 13 : 17;
      const dateAt = (h: number) => new Date(`${date}T${String(h).padStart(2, "0")}:00:00`);

      // Attribute some consumer bookings to the demo account so "My trips",
      // reviews and the dashboard "Registered" badge have real data.
      const assignDemo =
        source !== "manual" &&
        (rand() < 0.05 ||
          (status === "completed" && demoCompleted < 4 && rand() < 0.6));
      if (assignDemo && status === "completed") demoCompleted++;
      const custName = assignDemo ? demoConsumer.name : name;
      const custEmail = assignDemo ? demoConsumer.email : email;
      const custPhone = assignDemo
        ? demoConsumer.phone
        : `(555) 01${String(Math.floor(rand() * 90) + 10)}-${String(Math.floor(rand() * 9000) + 1000)}`;

      bookingValues.push({
        code: code(),
        marinaId: marina.id,
        boatId: boat.id,
        consumerId: assignDemo ? demoConsumer.id : null,
        customerName: custName,
        customerEmail: custEmail,
        customerPhone: custPhone,
        date,
        slot,
        partySize: Math.max(1, Math.min(boat.capacity, Math.floor(rand() * boat.capacity) + 1)),
        addOnsSnapshot: myAddOns.map((a) => ({ name: a.name, priceCents: a.priceCents })),
        subtotalCents: subtotal,
        addOnCents,
        feeCents: Math.round((subtotal * marina.platformFeePct) / 100),
        totalCents: subtotal + addOnCents,
        status,
        paymentStatus: status === "cancelled" ? "refunded" : source === "manual" && dayOffset >= 0 ? "unpaid" : "paid",
        paymentRef: status === "cancelled" ? "" : `pi_demo_${Math.floor(rand() * 1e10).toString(36)}`,
        source,
        waiverSignedAt: status === "pending" ? null : createdAt,
        checkInAt: status === "checked_in" || status === "completed" ? dateAt(slotStartHour) : null,
        checkOutAt: status === "completed" ? dateAt(slotEndHour) : null,
        createdAt,
      });

      if (status === "completed" && rand() < 0.45) {
        reviewValues.push({
          marinaId: marina.id,
          boatId: boat.id,
          customerName: name,
          rating: rand() < 0.72 ? 5 : rand() < 0.8 ? 4 : 3,
          comment: pick(comments),
          createdAt: dateAt(20),
        });
      }
    }
  }

  await db.insert(bookings).values(bookingValues);
  await db.insert(reviews).values(reviewValues);

  // Demo consumer wishlist — a few popular boats across both lakes.
  const wishBoatIds = [boatRows[0].id, boatRows[4].id, boatRows[8].id, boatRows[12].id];
  await db
    .insert(wishlist)
    .values(wishBoatIds.map((boatId) => ({ consumerId: demoConsumer.id, boatId })))
    .onConflictDoNothing();

  console.log(`Seeded: ${marinaRows.length} marinas, ${boatRows.length} boats, ${consumerRows.length} consumers, ${bookingValues.length} bookings, ${reviewValues.length} reviews.`);
  console.log("\nDemo dashboard logins (password: lakepass123):");
  console.log("  owner@eaglecove.demo   (Owner   – Eagle Cove Marina)");
  console.log("  manager@eaglecove.demo (Manager – Eagle Cove Marina)");
  console.log("  dock@eaglecove.demo    (Staff   – Eagle Cove Marina)");
  console.log("  owner@kimberling.demo / owner@lakemurray.demo / owner@tippspoint.demo");
  console.log("\nDemo consumer login (password: lakepass123):");
  console.log("  demo@lakepass.app  (Alex Rivera — has trips, wishlist, saved profile)");
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
