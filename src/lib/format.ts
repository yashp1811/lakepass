export function money(cents: number): string {
  return (cents / 100).toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
  });
}

export function isoToday(): string {
  return toISODate(new Date());
}

export function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function prettyDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export const SLOT_LABELS: Record<string, string> = {
  FULL: "Full day (9 AM – 5 PM)",
  AM: "Morning (9 AM – 1 PM)",
  PM: "Afternoon (1 PM – 5 PM)",
};

export const BOAT_TYPE_LABELS: Record<string, string> = {
  pontoon: "Pontoon",
  tritoon: "Tritoon",
  ski: "Ski Boat",
  fishing: "Fishing Boat",
  deck: "Deck Boat",
  jetski: "Jet Ski",
};
