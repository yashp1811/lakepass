import { headers } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { getDashboardContext } from "@/lib/auth";
import { updateMarinaSettings } from "../actions";
import CopyButton from "./CopyButton";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const ctx = (await getDashboardContext())!;
  if (ctx.session.role === "staff") redirect("/dashboard");
  const { marina } = ctx;

  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? "http";
  const origin = `${proto}://${host}`;

  const snippet = `<div data-lakepass-widget data-marina="${marina.slug}" data-primary="${marina.brandColor}"></div>
<script src="${origin}/embed.js" async></script>`;

  const input =
    "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-slate-400";
  const label = "block text-xs font-bold uppercase tracking-wide text-slate-400 mb-1.5";

  return (
    <div className="max-w-3xl space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Widget &amp; settings</h1>

      {/* Widget */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
        <h2 className="font-bold text-slate-900">Booking widget for your website</h2>
        <p className="text-sm text-slate-500 mt-1">
          Paste these two lines anywhere on your site. Bookings appear in this
          dashboard instantly and respect the same availability rules.
        </p>
        <div className="relative mt-4">
          <pre className="rounded-xl bg-slate-900 text-slate-100 text-xs p-4 overflow-x-auto leading-relaxed">
            {snippet}
          </pre>
          <CopyButton text={snippet} />
        </div>
        <div className="flex flex-wrap gap-4 mt-4 text-sm font-semibold">
          <Link
            href={`/widget/${marina.slug}`}
            target="_blank"
            className="flex items-center gap-1.5 text-cyan-700 hover:underline"
          >
            <ExternalLink size={14} /> Preview your widget
          </Link>
          <Link
            href="/embed-demo"
            target="_blank"
            className="flex items-center gap-1.5 text-cyan-700 hover:underline"
          >
            <ExternalLink size={14} /> See it embedded on a demo marina site
          </Link>
        </div>
      </div>

      {/* Marina settings */}
      <form action={updateMarinaSettings} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-4">
        <h2 className="font-bold text-slate-900">Marina profile</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className={label}>Phone</label>
            <input name="phone" defaultValue={marina.phone} className={input} />
          </div>
          <div>
            <label className={label}>Email</label>
            <input name="email" type="email" defaultValue={marina.email} className={input} />
          </div>
          <div className="sm:col-span-2">
            <label className={label}>Description (shown to customers)</label>
            <textarea name="description" rows={3} defaultValue={marina.description} className={input} />
          </div>
          <div>
            <label className={label}>Street address</label>
            <input name="address" defaultValue={marina.address} placeholder="123 Lakeshore Dr, City, ST" className={input} />
          </div>
          <div>
            <label className={label}>Hours</label>
            <input name="hours" defaultValue={marina.hours} placeholder="Open 7 days, 8am–6pm" className={input} />
          </div>
          <div className="sm:col-span-2">
            <label className={label}>Rental policies (shown to customers)</label>
            <textarea name="policies" rows={2} defaultValue={marina.policies} placeholder="Cancellation, deposit, fuel and age policies…" className={input} />
          </div>
          <div>
            <label className={label}>Brand color</label>
            <div className="flex items-center gap-3">
              <input
                type="color"
                name="brandColor"
                defaultValue={marina.brandColor}
                className="h-11 w-16 rounded-lg border border-slate-200 cursor-pointer"
              />
              <span className="text-xs text-slate-400">
                Used on your widget, booking pages and tickets.
              </span>
            </div>
          </div>
        </div>
        <button className="rounded-xl bg-slate-900 hover:bg-slate-700 text-white font-semibold text-sm px-6 py-3 transition">
          Save settings
        </button>
      </form>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
        <h2 className="font-bold text-slate-900">Payouts</h2>
        <p className="text-sm text-slate-500 mt-1">
          Platform fee: <strong>{marina.platformFeePct}%</strong> per booking.
          In production, payouts run through Stripe Connect to your bank
          account daily. This MVP simulates payments — see the documentation
          for the integration plan.
        </p>
      </div>
    </div>
  );
}
