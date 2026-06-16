"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Users, Waves } from "lucide-react";
import BookingFlow, {
  type FlowAddOn,
  type FlowBoat,
} from "@/components/booking/BookingFlow";
import { money, BOAT_TYPE_LABELS } from "@/lib/format";

type WidgetBoat = FlowBoat & { type: string; photo: string };

export default function WidgetApp({
  marina,
  boats,
  addOns,
  primary,
}: {
  marina: { name: string; lake: string };
  boats: WidgetBoat[];
  addOns: FlowAddOn[];
  primary: string;
}) {
  const [selected, setSelected] = useState<WidgetBoat | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  // Report content height to the host page so embed.js can size the iframe.
  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const post = () =>
      window.parent?.postMessage(
        { type: "lakepass:resize", height: el.scrollHeight + 2 },
        "*"
      );
    const ro = new ResizeObserver(post);
    ro.observe(el);
    post();
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={rootRef} className="bg-white">
      <div className="max-w-md mx-auto p-4">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-bold text-slate-900">
              {selected ? selected.name : `Book a boat at ${marina.name}`}
            </h2>
            <p className="text-xs text-slate-400">{marina.lake}</p>
          </div>
          {selected && (
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800"
            >
              <ArrowLeft size={13} /> All boats
            </button>
          )}
        </div>

        {!selected ? (
          <div className="grid gap-3">
            {boats.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => setSelected(b)}
                className="flex gap-3 rounded-xl border border-slate-200 p-2.5 text-left hover:border-slate-400 transition bg-white"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={b.photo}
                  alt={b.name}
                  className="w-24 h-20 rounded-lg object-cover shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-sm text-slate-900 truncate">{b.name}</div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {BOAT_TYPE_LABELS[b.type]} ·{" "}
                    <Users size={11} className="inline -mt-0.5" /> {b.capacity}
                  </div>
                  <div className="text-sm mt-1.5">
                    <span className="font-bold text-slate-900">
                      {money(b.fullDayPriceCents)}
                    </span>
                    <span className="text-slate-400 text-xs"> / day · </span>
                    <span className="text-slate-500 text-xs">
                      {money(b.halfDayPriceCents)} half day
                    </span>
                  </div>
                </div>
                <span
                  className="self-center rounded-lg px-3 py-1.5 text-xs font-bold text-white shrink-0"
                  style={{ backgroundColor: primary }}
                >
                  Book
                </span>
              </button>
            ))}
          </div>
        ) : (
          <BookingFlow
            boat={selected}
            addOns={addOns}
            source="widget"
            primary={primary}
            compact
            onBack={() => setSelected(null)}
          />
        )}

        <div className="flex items-center justify-center gap-1.5 mt-5 text-[11px] text-slate-400">
          <Waves size={12} /> Powered by <strong className="text-slate-500">Lake Pass</strong>
        </div>
      </div>
    </div>
  );
}
