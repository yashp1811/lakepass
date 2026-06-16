"use client";

import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import clsx from "clsx";

export type DayAvailability = { FULL: boolean; AM: boolean; PM: boolean };

function isoDate(y: number, m: number, d: number) {
  return `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

export default function AvailabilityCalendar({
  boatId,
  selected,
  onSelect,
  primary = "#0e7490",
  compact = false,
}: {
  boatId: number;
  selected: string | null;
  onSelect: (date: string, availability: DayAvailability) => void;
  primary?: string;
  compact?: boolean;
}) {
  const today = useMemo(() => new Date(), []);
  const todayIso = isoDate(today.getFullYear(), today.getMonth(), today.getDate());
  const [month, setMonth] = useState(() => ({
    y: today.getFullYear(),
    m: today.getMonth(),
  }));
  const [days, setDays] = useState<Record<string, DayAvailability>>({});
  const [loading, setLoading] = useState(true);

  const start = isoDate(month.y, month.m, 1);
  const lastDay = new Date(month.y, month.m + 1, 0).getDate();
  const end = isoDate(month.y, month.m, lastDay);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetch(`/api/boats/${boatId}/availability?start=${start}&end=${end}`)
      .then((r) => r.json())
      .then((data) => {
        if (!cancelled) {
          setDays(data.days ?? {});
          setLoading(false);
        }
      })
      .catch(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [boatId, start, end]);

  const firstDow = new Date(month.y, month.m, 1).getDay();
  const monthLabel = new Date(month.y, month.m, 1).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
  const atCurrentMonth =
    month.y === today.getFullYear() && month.m === today.getMonth();

  return (
    <div className={clsx("select-none", compact ? "text-sm" : "")}>
      <div className="flex items-center justify-between mb-2">
        <button
          type="button"
          aria-label="Previous month"
          disabled={atCurrentMonth}
          onClick={() => setMonth(({ y, m }) => (m === 0 ? { y: y - 1, m: 11 } : { y, m: m - 1 }))}
          className="p-1.5 rounded-lg hover:bg-slate-100 disabled:opacity-30"
        >
          <ChevronLeft size={18} />
        </button>
        <div className="font-semibold text-slate-800">{monthLabel}</div>
        <button
          type="button"
          aria-label="Next month"
          onClick={() => setMonth(({ y, m }) => (m === 11 ? { y: y + 1, m: 0 } : { y, m: m + 1 }))}
          className="p-1.5 rounded-lg hover:bg-slate-100"
        >
          <ChevronRight size={18} />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs text-slate-400 mb-1">
        {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => (
          <div key={i}>{d}</div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {Array.from({ length: firstDow }).map((_, i) => (
          <div key={`pad-${i}`} />
        ))}
        {Array.from({ length: lastDay }).map((_, i) => {
          const iso = isoDate(month.y, month.m, i + 1);
          const av = days[iso];
          const isPast = iso < todayIso;
          const anyOpen = av && (av.FULL || av.AM || av.PM);
          const disabled = isPast || loading || !anyOpen;
          const isSelected = selected === iso;
          const partial = anyOpen && !av.FULL;
          return (
            <button
              key={iso}
              type="button"
              disabled={disabled}
              onClick={() => av && onSelect(iso, av)}
              style={isSelected ? { backgroundColor: primary, color: "#fff" } : undefined}
              className={clsx(
                "aspect-square rounded-lg text-sm font-medium flex flex-col items-center justify-center transition",
                disabled
                  ? "text-slate-300 cursor-not-allowed"
                  : "hover:bg-slate-100 text-slate-700 cursor-pointer",
                isSelected && "shadow"
              )}
            >
              <span>{i + 1}</span>
              {!disabled && !isSelected && (
                <span
                  className="w-1.5 h-1.5 rounded-full mt-0.5"
                  style={{ backgroundColor: partial ? "#f59e0b" : primary, opacity: 0.85 }}
                />
              )}
            </button>
          );
        })}
      </div>
      <div className="flex items-center gap-4 mt-2 text-xs text-slate-500">
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: primary }} /> Available
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-amber-500" /> Partially booked
        </span>
      </div>
    </div>
  );
}
