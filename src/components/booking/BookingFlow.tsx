"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import {
  Calendar,
  CheckCircle2,
  CreditCard,
  Loader2,
  Lock,
  Users,
} from "lucide-react";
import clsx from "clsx";
import AvailabilityCalendar, { type DayAvailability } from "./AvailabilityCalendar";
import { money, prettyDate, SLOT_LABELS } from "@/lib/format";

export type FlowBoat = {
  id: number;
  name: string;
  capacity: number;
  halfDayPriceCents: number;
  fullDayPriceCents: number;
};
export type FlowAddOn = {
  id: number;
  name: string;
  description: string;
  priceCents: number;
};

type Slot = "FULL" | "AM" | "PM";
type Step = "date" | "details" | "pay" | "done";

export type FlowPrefill = {
  name?: string;
  email?: string;
  phone?: string;
  cardBrand?: string;
  cardLast4?: string;
};

export default function BookingFlow({
  boat,
  addOns,
  source,
  primary = "#0e7490",
  compact = false,
  onBack,
  prefill,
}: {
  boat: FlowBoat;
  addOns: FlowAddOn[];
  source: "consumer" | "widget";
  primary?: string;
  compact?: boolean;
  onBack?: () => void;
  prefill?: FlowPrefill;
}) {
  const router = useRouter();
  const hasSavedCard = Boolean(prefill?.cardLast4);
  const [step, setStep] = useState<Step>("date");
  const [date, setDate] = useState<string | null>(null);
  const [dayAv, setDayAv] = useState<DayAvailability | null>(null);
  const [slot, setSlot] = useState<Slot | null>(null);
  const [partySize, setPartySize] = useState(2);
  const [selAddOns, setSelAddOns] = useState<number[]>([]);
  const [name, setName] = useState(prefill?.name ?? "");
  const [email, setEmail] = useState(prefill?.email ?? "");
  const [phone, setPhone] = useState(prefill?.phone ?? "");
  const [waiver, setWaiver] = useState(false);
  const [useSavedCard, setUseSavedCard] = useState(hasSavedCard);
  const [card, setCard] = useState("4242 4242 4242 4242");
  const [exp, setExp] = useState("12/28");
  const [cvc, setCvc] = useState("123");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<{
    code: string;
    qr: string;
  } | null>(null);

  const subtotal = slot === "FULL" ? boat.fullDayPriceCents : boat.halfDayPriceCents;
  const addOnTotal = addOns
    .filter((a) => selAddOns.includes(a.id))
    .reduce((s, a) => s + a.priceCents, 0);
  const total = subtotal + addOnTotal;

  const accent = { backgroundColor: primary, color: "#fff" };

  async function submit() {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          boatId: boat.id,
          date,
          slot,
          partySize,
          customerName: name,
          customerEmail: email,
          customerPhone: phone,
          addOnIds: selAddOns,
          waiverAccepted: waiver,
          source,
          payment: { demoCard: card.replaceAll(" ", "").slice(-4) },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Booking failed.");
      if (source === "consumer") {
        router.push(`/ticket/${data.booking.code}`);
        return;
      }
      const qr = await QRCode.toDataURL(data.booking.code, {
        width: 220,
        margin: 1,
      });
      setConfirmation({ code: data.booking.code, qr });
      setStep("done");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Booking failed.");
      // A conflict means our availability view was stale — go pick again.
      setStep("date");
      setSlot(null);
      setDayAv(null);
    } finally {
      setSubmitting(false);
    }
  }

  const input =
    "w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 outline-none focus:border-slate-400 bg-white";

  // ---------- DONE (widget inline confirmation) ----------
  if (step === "done" && confirmation) {
    return (
      <div className="text-center py-4">
        <CheckCircle2 className="mx-auto mb-3" size={44} style={{ color: primary }} />
        <h3 className="text-xl font-bold text-slate-900">You&apos;re booked!</h3>
        <p className="text-slate-500 text-sm mt-1">
          {boat.name} · {prettyDate(date!)} · {SLOT_LABELS[slot!]}
        </p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={confirmation.qr} alt="Booking QR code" className="mx-auto my-4 rounded-xl border border-slate-200" />
        <div className="font-mono text-lg font-bold tracking-wider text-slate-900">
          {confirmation.code}
        </div>
        <p className="text-xs text-slate-500 mt-2">
          Show this code at the dock. A confirmation email is on its way to {email}.
        </p>
        <button
          type="button"
          onClick={() => {
            setStep("date");
            setDate(null);
            setSlot(null);
            setConfirmation(null);
            onBack?.();
          }}
          className="mt-5 text-sm font-semibold underline text-slate-600"
        >
          Book another boat
        </button>
      </div>
    );
  }

  return (
    <div>
      {/* step indicator */}
      <div className="flex items-center gap-2 mb-4">
        {(["date", "details", "pay"] as Step[]).map((s, i) => {
          const idx = ["date", "details", "pay"].indexOf(step);
          const active = i <= idx;
          return (
            <div
              key={s}
              className="h-1.5 flex-1 rounded-full transition-colors"
              style={{ backgroundColor: active ? primary : "#e2e8f0" }}
            />
          );
        })}
      </div>

      {error && (
        <div className="mb-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm px-3.5 py-2.5">
          {error}
        </div>
      )}

      {/* ---------- STEP 1: date & slot ---------- */}
      {step === "date" && (
        <div>
          <h4 className="font-semibold text-slate-900 mb-3 flex items-center gap-2">
            <Calendar size={16} /> Pick a date
          </h4>
          <AvailabilityCalendar
            boatId={boat.id}
            selected={date}
            primary={primary}
            compact={compact}
            onSelect={(d, av) => {
              setDate(d);
              setDayAv(av);
              setSlot(null);
            }}
          />
          {date && dayAv && (
            <div className="mt-4">
              <h4 className="font-semibold text-slate-900 mb-2 text-sm">
                {prettyDate(date)} — choose a time
              </h4>
              <div className="grid gap-2">
                {(["FULL", "AM", "PM"] as Slot[]).map((s) => (
                  <button
                    key={s}
                    type="button"
                    disabled={!dayAv[s]}
                    onClick={() => setSlot(s)}
                    style={slot === s ? accent : undefined}
                    className={clsx(
                      "flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-sm font-medium transition",
                      slot === s
                        ? "border-transparent shadow"
                        : dayAv[s]
                          ? "border-slate-200 hover:border-slate-400 text-slate-700 bg-white"
                          : "border-slate-100 text-slate-300 cursor-not-allowed bg-slate-50"
                    )}
                  >
                    <span>{SLOT_LABELS[s]}</span>
                    <span className="font-bold">
                      {money(s === "FULL" ? boat.fullDayPriceCents : boat.halfDayPriceCents)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
          <button
            type="button"
            disabled={!date || !slot}
            onClick={() => setStep("details")}
            style={date && slot ? accent : undefined}
            className={clsx(
              "mt-4 w-full rounded-xl py-3 font-semibold text-sm transition",
              date && slot ? "shadow hover:opacity-90" : "bg-slate-100 text-slate-400 cursor-not-allowed"
            )}
          >
            Continue
          </button>
        </div>
      )}

      {/* ---------- STEP 2: details & add-ons ---------- */}
      {step === "details" && (
        <div className="space-y-4">
          <h4 className="font-semibold text-slate-900 flex items-center gap-2">
            <Users size={16} /> Your crew
          </h4>
          <div>
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
              Party size (max {boat.capacity})
            </label>
            <div className="flex items-center gap-3 mt-1.5">
              <button
                type="button"
                onClick={() => setPartySize((p) => Math.max(1, p - 1))}
                className="w-9 h-9 rounded-full border border-slate-200 font-bold text-slate-600 hover:bg-slate-50"
              >
                −
              </button>
              <span className="font-bold text-slate-900 w-8 text-center">{partySize}</span>
              <button
                type="button"
                onClick={() => setPartySize((p) => Math.min(boat.capacity, p + 1))}
                className="w-9 h-9 rounded-full border border-slate-200 font-bold text-slate-600 hover:bg-slate-50"
              >
                +
              </button>
            </div>
          </div>

          {addOns.length > 0 && (
            <div>
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                Extras
              </label>
              <div className="grid gap-2 mt-1.5">
                {addOns.map((a) => {
                  const checked = selAddOns.includes(a.id);
                  return (
                    <label
                      key={a.id}
                      className={clsx(
                        "flex items-start gap-3 rounded-xl border px-3.5 py-2.5 cursor-pointer transition",
                        checked ? "border-slate-400 bg-slate-50" : "border-slate-200 hover:border-slate-300"
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) =>
                          setSelAddOns((prev) =>
                            e.target.checked ? [...prev, a.id] : prev.filter((x) => x !== a.id)
                          )
                        }
                        className="mt-1 accent-slate-700"
                      />
                      <span className="flex-1">
                        <span className="flex justify-between text-sm font-medium text-slate-800">
                          <span>{a.name}</span>
                          <span>{money(a.priceCents)}</span>
                        </span>
                        {!compact && (
                          <span className="text-xs text-slate-500">{a.description}</span>
                        )}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          <div className="grid gap-2.5">
            <input className={input} placeholder="Full name" value={name} onChange={(e) => setName(e.target.value)} />
            <input className={input} placeholder="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            <input className={input} placeholder="Phone (optional)" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>

          <label className="flex items-start gap-2.5 text-xs text-slate-600 cursor-pointer">
            <input
              type="checkbox"
              checked={waiver}
              onChange={(e) => setWaiver(e.target.checked)}
              className="mt-0.5 accent-slate-700"
            />
            <span>
              I agree to the rental waiver &amp; liability release, and confirm the
              driver holds a valid license and meets the boat&apos;s age requirements.
            </span>
          </label>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setStep("date")}
              className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              Back
            </button>
            <button
              type="button"
              disabled={!name.trim() || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !waiver}
              onClick={() => setStep("pay")}
              style={name.trim() && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) && waiver ? accent : undefined}
              className={clsx(
                "flex-1 rounded-xl py-3 font-semibold text-sm transition",
                name.trim() && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) && waiver
                  ? "shadow hover:opacity-90"
                  : "bg-slate-100 text-slate-400 cursor-not-allowed"
              )}
            >
              Continue to payment
            </button>
          </div>
        </div>
      )}

      {/* ---------- STEP 3: payment ---------- */}
      {step === "pay" && (
        <div className="space-y-4">
          <h4 className="font-semibold text-slate-900 flex items-center gap-2">
            <CreditCard size={16} /> Payment
          </h4>

          <div className="rounded-xl bg-slate-50 border border-slate-200 px-4 py-3 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>{SLOT_LABELS[slot!]}</span>
              <span>{money(subtotal)}</span>
            </div>
            {addOns
              .filter((a) => selAddOns.includes(a.id))
              .map((a) => (
                <div key={a.id} className="flex justify-between text-slate-600 mt-1">
                  <span>{a.name}</span>
                  <span>{money(a.priceCents)}</span>
                </div>
              ))}
            <div className="flex justify-between font-bold text-slate-900 border-t border-slate-200 mt-2 pt-2">
              <span>Total</span>
              <span>{money(total)}</span>
            </div>
          </div>

          <div className="rounded-xl border border-dashed border-amber-300 bg-amber-50 text-amber-800 text-xs px-3.5 py-2.5">
            <strong>Demo mode:</strong> payments are simulated. In production this
            form is replaced by Stripe Elements with Stripe Connect payouts to the
            marina. Use the prefilled test card.
          </div>

          {hasSavedCard && (
            <label className="flex items-center gap-2.5 rounded-xl border border-slate-200 px-3.5 py-2.5 cursor-pointer text-sm">
              <input
                type="checkbox"
                checked={useSavedCard}
                onChange={(e) => setUseSavedCard(e.target.checked)}
                className="accent-slate-700"
              />
              <span className="font-medium text-slate-700">
                Use saved card — {prefill!.cardBrand} ending {prefill!.cardLast4}
              </span>
            </label>
          )}

          {!useSavedCard && (
            <div className="grid gap-2.5">
              <input className={input + " font-mono"} value={card} onChange={(e) => setCard(e.target.value)} placeholder="Card number" />
              <div className="grid grid-cols-2 gap-2.5">
                <input className={input + " font-mono"} value={exp} onChange={(e) => setExp(e.target.value)} placeholder="MM/YY" />
                <input className={input + " font-mono"} value={cvc} onChange={(e) => setCvc(e.target.value)} placeholder="CVC" />
              </div>
            </div>
          )}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setStep("details")}
              className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              Back
            </button>
            <button
              type="button"
              disabled={submitting || (!useSavedCard && card.replaceAll(" ", "").length < 15)}
              onClick={submit}
              style={accent}
              className="flex-1 rounded-xl py-3 font-semibold text-sm shadow hover:opacity-90 disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {submitting ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Lock size={14} />
              )}
              {submitting ? "Processing…" : `Pay ${money(total)}`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
