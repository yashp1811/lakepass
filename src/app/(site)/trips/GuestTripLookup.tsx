"use client";

import { useState } from "react";
import { Loader2, Search } from "lucide-react";
import TripList, { type Trip } from "./TripList";

export default function GuestTripLookup() {
  const [email, setEmail] = useState("");
  const [trips, setTrips] = useState<Trip[] | null>(null);
  const [loading, setLoading] = useState(false);

  async function lookup(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch(`/api/bookings/lookup?email=${encodeURIComponent(email)}`);
      const data = await res.json();
      setTrips(data.trips ?? []);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <form onSubmit={lookup} className="flex gap-2 mt-5">
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className="flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-slate-400"
        />
        <button
          type="submit"
          disabled={loading}
          className="rounded-xl bg-cyan-700 hover:bg-cyan-800 text-white font-semibold text-sm px-5 flex items-center gap-2 disabled:opacity-60"
        >
          {loading ? <Loader2 size={15} className="animate-spin" /> : <Search size={15} />}
          Find trips
        </button>
      </form>

      {trips !== null && <div className="mt-8"><TripList trips={trips} /></div>}
    </div>
  );
}
