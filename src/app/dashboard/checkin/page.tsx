import { and, eq } from "drizzle-orm";
import { QrCode, ScanLine } from "lucide-react";
import { db, boats, bookings } from "@/db";
import { getDashboardContext } from "@/lib/auth";
import { money, prettyDate, SLOT_LABELS } from "@/lib/format";
import StatusBadge from "@/components/StatusBadge";
import { bookingAction } from "../actions";

export const dynamic = "force-dynamic";

export default async function CheckinPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ctx = (await getDashboardContext())!;
  const { marina } = ctx;
  const sp = await searchParams;
  const code = typeof sp.code === "string" ? sp.code.toUpperCase().trim() : "";

  let result: {
    id: number;
    code: string;
    date: string;
    slot: string;
    status: string;
    paymentStatus: string;
    customerName: string;
    customerPhone: string;
    customerEmail: string;
    partySize: number;
    totalCents: number;
    waiverSignedAt: Date | null;
    notes: string;
    boatName: string;
    addOnsSnapshot: { name: string; priceCents: number }[];
  } | null = null;

  if (code) {
    const [row] = await db
      .select({
        id: bookings.id,
        code: bookings.code,
        date: bookings.date,
        slot: bookings.slot,
        status: bookings.status,
        paymentStatus: bookings.paymentStatus,
        customerName: bookings.customerName,
        customerPhone: bookings.customerPhone,
        customerEmail: bookings.customerEmail,
        partySize: bookings.partySize,
        totalCents: bookings.totalCents,
        waiverSignedAt: bookings.waiverSignedAt,
        notes: bookings.notes,
        boatName: boats.name,
        addOnsSnapshot: bookings.addOnsSnapshot,
      })
      .from(bookings)
      .innerJoin(boats, eq(bookings.boatId, boats.id))
      .where(and(eq(bookings.code, code), eq(bookings.marinaId, marina.id)));
    result = row ?? null;
  }

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold text-slate-900 mb-1">Check-in station</h1>
      <p className="text-sm text-slate-500 mb-6">
        Scan the customer&apos;s QR code or type their booking code. (Camera
        scanning maps to the same lookup — codes are the QR payload.)
      </p>

      <form method="GET" className="flex gap-2">
        <div className="relative flex-1">
          <ScanLine size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
          <input
            name="code"
            defaultValue={code}
            placeholder="LP-XXXXXX"
            autoFocus
            className="w-full rounded-xl border border-slate-200 bg-white pl-11 pr-4 py-3.5 font-mono text-lg tracking-widest uppercase outline-none focus:border-slate-400"
          />
        </div>
        <button className="rounded-xl bg-slate-900 hover:bg-slate-700 text-white font-semibold px-6 transition">
          Find
        </button>
      </form>

      {code && !result && (
        <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 text-red-700 px-5 py-4 text-sm">
          No booking with code <strong className="font-mono">{code}</strong> at {marina.name}.
        </div>
      )}

      {result && (
        <div className="mt-6 bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <QrCode size={20} className="text-slate-400" />
              <span className="font-mono font-bold text-lg text-slate-900">{result.code}</span>
            </div>
            <StatusBadge status={result.status} />
          </div>
          <div className="p-6 grid sm:grid-cols-2 gap-x-6 gap-y-3 text-sm">
            <Field label="Boat" value={result.boatName} />
            <Field label="When" value={`${prettyDate(result.date)} · ${SLOT_LABELS[result.slot]}`} />
            <Field label="Customer" value={`${result.customerName} (${result.partySize} guests)`} />
            <Field label="Contact" value={`${result.customerPhone || "—"} · ${result.customerEmail}`} />
            <Field
              label="Payment"
              value={`${money(result.totalCents)} · ${result.paymentStatus}`}
            />
            <Field
              label="Waiver"
              value={result.waiverSignedAt ? "Signed electronically ✓" : "NOT signed — collect at dock"}
            />
            {result.addOnsSnapshot.length > 0 && (
              <Field
                label="Add-ons"
                value={result.addOnsSnapshot.map((a) => a.name).join(", ")}
              />
            )}
            {result.notes && <Field label="Notes" value={result.notes} />}
          </div>
          <div className="px-6 pb-6 flex gap-2">
            {["pending", "confirmed"].includes(result.status) && (
              <ActionForm id={result.id} action="check_in" label="Check in →" cls="bg-emerald-600 hover:bg-emerald-700" code={result.code} />
            )}
            {result.status === "checked_in" && (
              <ActionForm id={result.id} action="check_out" label="Check out & complete" cls="bg-slate-700 hover:bg-slate-900" code={result.code} />
            )}
            {result.paymentStatus === "unpaid" && result.status !== "cancelled" && (
              <ActionForm id={result.id} action="mark_paid" label="Mark paid" cls="bg-amber-500 hover:bg-amber-600" code={result.code} />
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs font-bold uppercase tracking-wide text-slate-400">{label}</div>
      <div className="text-slate-800 mt-0.5">{value}</div>
    </div>
  );
}

function ActionForm({
  id,
  action,
  label,
  cls,
  code,
}: {
  id: number;
  action: "check_in" | "check_out" | "mark_paid";
  label: string;
  cls: string;
  code: string;
}) {
  return (
    <form
      action={async () => {
        "use server";
        await bookingAction(id, action);
        const { redirect } = await import("next/navigation");
        redirect(`/dashboard/checkin?code=${code}`);
      }}
    >
      <button className={`rounded-xl text-white font-bold text-sm px-5 py-3 transition ${cls}`}>
        {label}
      </button>
    </form>
  );
}
