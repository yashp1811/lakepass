import { Heart } from "lucide-react";
import clsx from "clsx";
import { toggleWishlist } from "@/app/(site)/actions";

/**
 * Heart toggle backed by a server action. Rendered on boat cards and the boat
 * detail page. When signed out, the action redirects to /account.
 */
export default function WishlistButton({
  boatId,
  saved,
  back,
  variant = "icon",
}: {
  boatId: number;
  saved: boolean;
  back: string;
  variant?: "icon" | "full";
}) {
  return (
    <form action={toggleWishlist}>
      <input type="hidden" name="boatId" value={boatId} />
      <input type="hidden" name="back" value={back} />
      {variant === "icon" ? (
        <button
          aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
          className="w-9 h-9 rounded-full bg-white/90 backdrop-blur flex items-center justify-center shadow hover:scale-105 transition"
        >
          <Heart size={17} className={clsx(saved ? "fill-rose-500 text-rose-500" : "text-slate-600")} />
        </button>
      ) : (
        <button
          className={clsx(
            "flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition",
            saved
              ? "border-rose-200 bg-rose-50 text-rose-600"
              : "border-slate-200 text-slate-600 hover:border-slate-400"
          )}
        >
          <Heart size={16} className={clsx(saved && "fill-rose-500 text-rose-500")} />
          {saved ? "Saved" : "Save"}
        </button>
      )}
    </form>
  );
}
