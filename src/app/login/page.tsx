import Link from "next/link";
import { redirect } from "next/navigation";
import { Waves } from "lucide-react";
import { authenticate, createSession, getSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

async function login(formData: FormData) {
  "use server";
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const user = await authenticate(email, password);
  if (!user) redirect("/login?error=1");
  await createSession(user);
  redirect("/dashboard");
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (await getSession()) redirect("/dashboard");
  const sp = await searchParams;
  const error = sp.error === "1";

  const input =
    "w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-slate-400";

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <Link href="/" className="flex items-center justify-center gap-2 font-bold text-xl text-slate-900 mb-6">
          <span className="w-10 h-10 rounded-xl bg-cyan-700 text-white flex items-center justify-center">
            <Waves size={22} />
          </span>
          Lake Pass
        </Link>
        <div className="bg-white rounded-2xl shadow-lg border border-slate-100 p-7">
          <h1 className="text-xl font-bold text-slate-900">Marina dashboard</h1>
          <p className="text-sm text-slate-500 mt-1">
            Sign in to manage your fleet, bookings and payouts.
          </p>

          {error && (
            <div className="mt-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-2.5">
              Invalid email or password.
            </div>
          )}

          <form action={login} className="mt-5 space-y-3">
            <input name="email" type="email" required placeholder="Email" className={input} />
            <input name="password" type="password" required placeholder="Password" className={input} />
            <button
              type="submit"
              className="w-full rounded-xl bg-cyan-700 hover:bg-cyan-800 text-white font-semibold text-sm py-3 transition"
            >
              Sign in
            </button>
          </form>

          <div className="mt-5 rounded-xl bg-slate-50 border border-slate-100 px-4 py-3 text-xs text-slate-500 leading-relaxed">
            <strong className="text-slate-700">Demo accounts</strong> (password{" "}
            <code className="font-mono">lakepass123</code>):
            <br />
            owner@eaglecove.demo · manager@eaglecove.demo · dock@eaglecove.demo
            <br />
            owner@kimberling.demo · owner@lakemurray.demo · owner@tippspoint.demo
          </div>
        </div>
        <p className="text-center text-xs text-slate-400 mt-4">
          <Link href="/" className="hover:underline">← Back to Lake Pass</Link>
        </p>
      </div>
    </div>
  );
}
