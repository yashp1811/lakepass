import Link from "next/link";
import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import {
  CreditCard,
  Heart,
  IdCard,
  LogOut,
  Search as SearchIcon,
  ShieldCheck,
  Ticket,
} from "lucide-react";
import { db, savedSearches } from "@/db";
import { getCurrentConsumer } from "@/lib/consumer-auth";
import { decryptField, maskTail } from "@/lib/crypto";
import { deleteSavedSearch, logout, updateProfile } from "../../actions";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const c = await getCurrentConsumer();
  if (!c) redirect("/account");

  const searches = await db
    .select()
    .from(savedSearches)
    .where(eq(savedSearches.consumerId, c.id))
    .orderBy(desc(savedSearches.createdAt));

  const dlMasked = maskTail(decryptField(c.dlNumberEnc));
  const policyMasked = maskTail(decryptField(c.insurancePolicyEnc));

  const input =
    "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-slate-400";
  const label = "block text-xs font-bold uppercase tracking-wide text-slate-400 mb-1.5";

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Hi, {c.name.split(" ")[0]}</h1>
          <p className="text-sm text-slate-500">{c.email}</p>
        </div>
        <form action={logout}>
          <button className="flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-slate-800">
            <LogOut size={15} /> Sign out
          </button>
        </form>
      </div>

      <div className="grid sm:grid-cols-3 gap-3 mb-8">
        <Link href="/trips" className="rounded-2xl border border-slate-100 shadow-sm p-4 hover:shadow-md transition flex items-center gap-3">
          <Ticket className="text-cyan-700" size={20} /> <span className="font-semibold text-slate-800">My trips</span>
        </Link>
        <Link href="/wishlist" className="rounded-2xl border border-slate-100 shadow-sm p-4 hover:shadow-md transition flex items-center gap-3">
          <Heart className="text-rose-500" size={20} /> <span className="font-semibold text-slate-800">Wishlist</span>
        </Link>
        <Link href="/search" className="rounded-2xl border border-slate-100 shadow-sm p-4 hover:shadow-md transition flex items-center gap-3">
          <SearchIcon className="text-slate-600" size={20} /> <span className="font-semibold text-slate-800">Find boats</span>
        </Link>
      </div>

      <form action={updateProfile} className="space-y-6">
        {/* Personal */}
        <section className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
          <h2 className="font-bold text-slate-900 mb-4">Personal details</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className={label}>Full name</label>
              <input name="name" defaultValue={c.name} className={input} required />
            </div>
            <div>
              <label className={label}>Phone</label>
              <input name="phone" defaultValue={c.phone} className={input} />
            </div>
          </div>
        </section>

        {/* License */}
        <section className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
          <h2 className="font-bold text-slate-900 flex items-center gap-2 mb-1">
            <IdCard size={18} /> Boating / driver&apos;s license
          </h2>
          <p className="text-xs text-slate-500 mb-4 flex items-center gap-1.5">
            <ShieldCheck size={13} className="text-emerald-600" />
            Encrypted at rest (AES-256-GCM). We show only the last 4 digits.
          </p>
          <div className="grid sm:grid-cols-3 gap-4">
            <div className="sm:col-span-1">
              <label className={label}>License number</label>
              <input name="dlNumber" defaultValue={dlMasked} placeholder="e.g. D1234567" className={input} />
            </div>
            <div>
              <label className={label}>Issuing state</label>
              <input name="dlState" defaultValue={c.dlState} maxLength={2} placeholder="MO" className={input} />
            </div>
            <div>
              <label className={label}>Expiry</label>
              <input name="dlExpiry" type="month" defaultValue={c.dlExpiry} className={input} />
            </div>
          </div>
        </section>

        {/* Insurance */}
        <section className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
          <h2 className="font-bold text-slate-900 mb-4">Boat insurance (optional)</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className={label}>Provider</label>
              <input name="insuranceProvider" defaultValue={c.insuranceProvider} placeholder="e.g. Progressive" className={input} />
            </div>
            <div>
              <label className={label}>Policy number (encrypted)</label>
              <input name="insurancePolicy" defaultValue={policyMasked} className={input} />
            </div>
          </div>
        </section>

        {/* Emergency */}
        <section className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
          <h2 className="font-bold text-slate-900 mb-4">Emergency contact</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className={label}>Contact name</label>
              <input name="emergencyName" defaultValue={c.emergencyName} className={input} />
            </div>
            <div>
              <label className={label}>Contact phone</label>
              <input name="emergencyPhone" defaultValue={c.emergencyPhone} className={input} />
            </div>
          </div>
        </section>

        {/* Payment */}
        <section className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
          <h2 className="font-bold text-slate-900 flex items-center gap-2 mb-1">
            <CreditCard size={18} /> Saved payment method
          </h2>
          <p className="text-xs text-slate-500 mb-4">
            {c.cardLast4
              ? `On file: ${c.cardBrand} ending ${c.cardLast4}. Enter a new card to replace it.`
              : "Add a card to check out faster. (Demo — stored as brand + last 4 only, like a Stripe payment method.)"}
          </p>
          <div className="sm:max-w-xs">
            <label className={label}>Card number</label>
            <input name="cardNumber" placeholder="4242 4242 4242 4242" className={input + " font-mono"} />
          </div>
        </section>

        <button className="rounded-xl bg-slate-900 hover:bg-slate-700 text-white font-semibold text-sm px-6 py-3 transition">
          Save profile
        </button>
      </form>

      {/* Saved searches */}
      <section className="mt-8 bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
        <h2 className="font-bold text-slate-900 mb-3">Saved searches</h2>
        {searches.length === 0 ? (
          <p className="text-sm text-slate-500">
            None yet — save a search from the{" "}
            <Link href="/search" className="text-cyan-700 font-semibold hover:underline">explore page</Link>.
          </p>
        ) : (
          <ul className="space-y-2">
            {searches.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 px-4 py-2.5">
                <Link href={`/search?${s.query}`} className="text-sm font-semibold text-slate-700 hover:text-cyan-700">
                  {s.label}
                </Link>
                <form action={deleteSavedSearch}>
                  <input type="hidden" name="id" value={s.id} />
                  <button className="text-xs font-bold text-red-500 hover:underline">Remove</button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
