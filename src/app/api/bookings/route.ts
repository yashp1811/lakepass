import { NextRequest, NextResponse } from "next/server";
import { BookingError, createBooking } from "@/lib/booking";
import { getConsumerSession } from "@/lib/consumer-auth";

export const dynamic = "force-dynamic";

/**
 * Creates a booking from the consumer site or the embeddable widget.
 * Payment is simulated for the MVP: the request carries a `payment.demoCard`
 * field standing in for a Stripe PaymentMethod id — see DOCUMENTATION.md.
 */
export async function POST(req: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const source = body.source === "widget" ? "widget" : "consumer";
  // Link the trip to the signed-in consumer (widget embeds are anonymous).
  const consumerSession = source === "consumer" ? await getConsumerSession() : null;

  try {
    const { booking, boat, marina } = await createBooking({
      boatId: Number(body.boatId),
      date: String(body.date ?? ""),
      slot: body.slot as "FULL" | "AM" | "PM",
      partySize: Number(body.partySize ?? 1),
      customerName: String(body.customerName ?? ""),
      customerEmail: String(body.customerEmail ?? ""),
      customerPhone: body.customerPhone ? String(body.customerPhone) : "",
      addOnIds: Array.isArray(body.addOnIds)
        ? body.addOnIds.map(Number)
        : [],
      waiverAccepted: body.waiverAccepted === true,
      consumerId: consumerSession?.consumerId,
      source,
    });
    return NextResponse.json({
      booking: {
        code: booking.code,
        date: booking.date,
        slot: booking.slot,
        totalCents: booking.totalCents,
        boatName: boat.name,
        marinaName: marina.name,
      },
    });
  } catch (e) {
    if (e instanceof BookingError) {
      return NextResponse.json({ error: e.message }, { status: 409 });
    }
    console.error(e);
    return NextResponse.json(
      { error: "Something went wrong. Try again." },
      { status: 500 }
    );
  }
}
