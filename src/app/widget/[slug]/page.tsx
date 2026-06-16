import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db, addOns, boats, marinas } from "@/db";
import WidgetApp from "./WidgetApp";

export const dynamic = "force-dynamic";

/**
 * Embeddable booking widget, loaded inside an iframe on the marina's own
 * website via /embed.js. Brand color can be overridden with ?primary=%23hex.
 */
export default async function WidgetPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { slug } = await params;
  const sp = await searchParams;

  const [marina] = await db.select().from(marinas).where(eq(marinas.slug, slug));
  if (!marina) notFound();

  const [boatRows, addOnRows] = await Promise.all([
    db
      .select()
      .from(boats)
      .where(and(eq(boats.marinaId, marina.id), eq(boats.status, "active"))),
    db
      .select()
      .from(addOns)
      .where(and(eq(addOns.marinaId, marina.id), eq(addOns.active, true))),
  ]);

  const primaryParam = typeof sp.primary === "string" ? sp.primary : "";
  const primary = /^#[0-9a-fA-F]{6}$/.test(primaryParam)
    ? primaryParam
    : marina.brandColor;

  return (
    <WidgetApp
      marina={{ name: marina.name, lake: marina.lake }}
      boats={boatRows.map((b) => ({
        id: b.id,
        name: b.name,
        type: b.type,
        capacity: b.capacity,
        photo: b.photos[0] ?? "",
        halfDayPriceCents: b.halfDayPriceCents,
        fullDayPriceCents: b.fullDayPriceCents,
      }))}
      addOns={addOnRows.map((a) => ({
        id: a.id,
        name: a.name,
        description: a.description,
        priceCents: a.priceCents,
      }))}
      primary={primary}
    />
  );
}
