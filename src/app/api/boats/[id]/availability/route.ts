import { NextRequest, NextResponse } from "next/server";
import { getBoatAvailability } from "@/lib/availability";

export const dynamic = "force-dynamic";

const ISO = /^\d{4}-\d{2}-\d{2}$/;

export async function GET(
  req: NextRequest,
  ctx: { params: Promise<{ id: string }> }
) {
  const { id } = await ctx.params;
  const boatId = Number(id);
  const { searchParams } = new URL(req.url);
  const start = searchParams.get("start") ?? "";
  const end = searchParams.get("end") ?? "";

  if (!Number.isInteger(boatId) || !ISO.test(start) || !ISO.test(end)) {
    return NextResponse.json({ error: "Invalid parameters" }, { status: 400 });
  }
  // Cap range to ~3 months to keep queries bounded.
  const span =
    (new Date(end + "T00:00:00").getTime() -
      new Date(start + "T00:00:00").getTime()) /
    86400000;
  if (span < 0 || span > 100) {
    return NextResponse.json({ error: "Range too large" }, { status: 400 });
  }

  const { days } = await getBoatAvailability(boatId, start, end);
  return NextResponse.json({ days });
}
