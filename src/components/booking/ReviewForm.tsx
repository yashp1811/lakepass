"use client";

import { useState } from "react";
import { Star } from "lucide-react";
import clsx from "clsx";
import { submitReview } from "@/app/(site)/actions";

export default function ReviewForm({ code }: { code: string }) {
  const [rating, setRating] = useState(5);
  const [hover, setHover] = useState(0);

  return (
    <form action={submitReview} className="space-y-3">
      <input type="hidden" name="code" value={code} />
      <input type="hidden" name="rating" value={rating} />
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((i) => (
          <button
            key={i}
            type="button"
            onClick={() => setRating(i)}
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(0)}
            aria-label={`${i} star${i > 1 ? "s" : ""}`}
          >
            <Star
              size={26}
              className={clsx(
                "transition",
                i <= (hover || rating) ? "fill-amber-400 text-amber-400" : "text-slate-300"
              )}
            />
          </button>
        ))}
      </div>
      <textarea
        name="comment"
        rows={3}
        placeholder="How was your day on the water?"
        className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-slate-400"
      />
      <button className="rounded-xl bg-slate-900 hover:bg-slate-700 text-white font-semibold text-sm px-5 py-2.5 transition">
        Submit review
      </button>
    </form>
  );
}
