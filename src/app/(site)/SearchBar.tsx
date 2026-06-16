"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Search } from "lucide-react";

export default function SearchBar({ minDate }: { minDate: string }) {
  const router = useRouter();
  const [lake, setLake] = useState("");
  const [date, setDate] = useState("");
  const [type, setType] = useState("");
  const [guests, setGuests] = useState("");
  const [maxPrice, setMaxPrice] = useState("");

  function go() {
    const params = new URLSearchParams();
    if (lake) params.set("lake", lake);
    if (date) params.set("date", date);
    if (type) params.set("type", type);
    if (guests) params.set("guests", guests);
    if (maxPrice) params.set("maxPrice", maxPrice);
    router.push(`/search?${params.toString()}`);
  }

  const field =
    "bg-transparent text-sm text-slate-800 outline-none w-full placeholder:text-slate-400";

  return (
    <div className="bg-white rounded-2xl shadow-lg p-2 flex flex-col sm:flex-row gap-2">
      <label className="flex-1 px-3 py-2 border-b sm:border-b-0 sm:border-r border-slate-100">
        <span className="block text-[11px] font-bold uppercase tracking-wide text-slate-400 text-left">Lake</span>
        <select value={lake} onChange={(e) => setLake(e.target.value)} className={field}>
          <option value="">Any lake</option>
          <option>Table Rock Lake</option>
          <option>Lake Murray</option>
        </select>
      </label>
      <label className="flex-1 px-3 py-2 border-b sm:border-b-0 sm:border-r border-slate-100">
        <span className="block text-[11px] font-bold uppercase tracking-wide text-slate-400 text-left">Date</span>
        <input type="date" min={minDate} value={date} onChange={(e) => setDate(e.target.value)} className={field} />
      </label>
      <label className="flex-1 px-3 py-2 border-b sm:border-b-0 sm:border-r border-slate-100">
        <span className="block text-[11px] font-bold uppercase tracking-wide text-slate-400 text-left">Boat type</span>
        <select value={type} onChange={(e) => setType(e.target.value)} className={field}>
          <option value="">Any type</option>
          <option value="pontoon">Pontoon</option>
          <option value="tritoon">Tritoon</option>
          <option value="ski">Ski boat</option>
          <option value="deck">Deck boat</option>
          <option value="fishing">Fishing boat</option>
          <option value="jetski">Jet ski</option>
        </select>
      </label>
      <label className="flex-1 px-3 py-2 border-b sm:border-b-0 sm:border-r border-slate-100">
        <span className="block text-[11px] font-bold uppercase tracking-wide text-slate-400 text-left">Guests</span>
        <input
          type="number"
          min={1}
          max={15}
          placeholder="Any"
          value={guests}
          onChange={(e) => setGuests(e.target.value)}
          className={field}
        />
      </label>
      <label className="flex-1 px-3 py-2">
        <span className="block text-[11px] font-bold uppercase tracking-wide text-slate-400 text-left">Max $/day</span>
        <input
          type="number"
          min={50}
          step={25}
          placeholder="Any"
          value={maxPrice}
          onChange={(e) => setMaxPrice(e.target.value)}
          className={field}
        />
      </label>
      <button
        onClick={go}
        className="rounded-xl bg-cyan-700 hover:bg-cyan-800 text-white font-semibold px-6 py-3 flex items-center justify-center gap-2 transition"
      >
        <Search size={16} /> Search
      </button>
    </div>
  );
}
