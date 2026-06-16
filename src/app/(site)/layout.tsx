import Link from "next/link";
import { Heart, MapPin, UserRound, Waves } from "lucide-react";
import { getConsumerSession } from "@/lib/consumer-auth";

export const dynamic = "force-dynamic";

export default async function SiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getConsumerSession();

  return (
    <div className="flex flex-col min-h-screen">
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur border-b border-slate-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-bold text-lg text-slate-900">
            <span className="w-9 h-9 rounded-xl bg-cyan-700 text-white flex items-center justify-center">
              <Waves size={20} />
            </span>
            Lake Pass
          </Link>
          <nav className="flex items-center gap-0.5 sm:gap-1 text-sm font-semibold text-slate-600">
            <Link href="/search" className="px-2.5 sm:px-3 py-2 rounded-lg hover:bg-slate-50 hover:text-slate-900">
              Explore
            </Link>
            <Link href="/marinas" className="hidden sm:flex items-center gap-1 px-3 py-2 rounded-lg hover:bg-slate-50 hover:text-slate-900">
              <MapPin size={15} /> Marinas
            </Link>
            <Link href="/wishlist" className="px-2.5 sm:px-3 py-2 rounded-lg hover:bg-slate-50 hover:text-slate-900 flex items-center gap-1">
              <Heart size={15} /> <span className="hidden sm:inline">Wishlist</span>
            </Link>
            <Link href="/trips" className="px-2.5 sm:px-3 py-2 rounded-lg hover:bg-slate-50 hover:text-slate-900">
              Trips
            </Link>
            {session ? (
              <Link
                href="/account/profile"
                className="ml-1 px-3 py-2 rounded-xl bg-slate-900 text-white hover:bg-slate-700 flex items-center gap-1.5"
              >
                <UserRound size={15} /> {session.name.split(" ")[0]}
              </Link>
            ) : (
              <Link
                href="/account"
                className="ml-1 px-3 sm:px-4 py-2 rounded-xl border border-slate-200 hover:border-slate-400 text-slate-700 flex items-center gap-1.5"
              >
                <UserRound size={15} /> Sign in
              </Link>
            )}
          </nav>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-slate-100 mt-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm text-slate-500">
          <span className="flex items-center gap-2 font-semibold text-slate-700">
            <Waves size={16} className="text-cyan-700" /> Lake Pass
          </span>
          <span className="flex items-center gap-4">
            <Link href="/marinas" className="hover:text-slate-800">Partner marinas</Link>
            <Link href="/login" className="hover:text-slate-800">For marinas</Link>
          </span>
          <span>MVP demo — payments simulated</span>
        </div>
      </footer>
    </div>
  );
}
