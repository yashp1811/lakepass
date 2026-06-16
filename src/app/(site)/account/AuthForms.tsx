"use client";

import { useActionState, useState } from "react";
import { Loader2 } from "lucide-react";
import { login, signup, type AuthState } from "../actions";

export default function AuthForms() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [loginState, loginAction, loginPending] = useActionState<AuthState, FormData>(login, null);
  const [signupState, signupAction, signupPending] = useActionState<AuthState, FormData>(signup, null);

  const input =
    "w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-slate-400";

  return (
    <div className="mt-6 bg-white rounded-2xl shadow-lg border border-slate-100 p-6">
      <div className="grid grid-cols-2 gap-1 bg-slate-100 rounded-xl p-1 mb-5">
        <button
          type="button"
          onClick={() => setMode("login")}
          className={`rounded-lg py-2 text-sm font-semibold transition ${mode === "login" ? "bg-white shadow text-slate-900" : "text-slate-500"}`}
        >
          Sign in
        </button>
        <button
          type="button"
          onClick={() => setMode("signup")}
          className={`rounded-lg py-2 text-sm font-semibold transition ${mode === "signup" ? "bg-white shadow text-slate-900" : "text-slate-500"}`}
        >
          Create account
        </button>
      </div>

      {mode === "login" ? (
        <form action={loginAction} className="space-y-3">
          {loginState?.error && (
            <div className="rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-2.5">
              {loginState.error}
            </div>
          )}
          <input name="email" type="email" required placeholder="Email" className={input} />
          <input name="password" type="password" required placeholder="Password" className={input} />
          <button
            type="submit"
            disabled={loginPending}
            className="w-full rounded-xl bg-cyan-700 hover:bg-cyan-800 text-white font-semibold text-sm py-3 transition disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {loginPending && <Loader2 size={15} className="animate-spin" />}
            Sign in
          </button>
        </form>
      ) : (
        <form action={signupAction} className="space-y-3">
          {signupState?.error && (
            <div className="rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-2.5">
              {signupState.error}
            </div>
          )}
          <input name="name" required placeholder="Full name" className={input} />
          <input name="email" type="email" required placeholder="Email" className={input} />
          <input name="phone" placeholder="Phone (optional)" className={input} />
          <input name="password" type="password" required placeholder="Password (min 8 chars)" className={input} />
          <button
            type="submit"
            disabled={signupPending}
            className="w-full rounded-xl bg-cyan-700 hover:bg-cyan-800 text-white font-semibold text-sm py-3 transition disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {signupPending && <Loader2 size={15} className="animate-spin" />}
            Create account
          </button>
        </form>
      )}

      <p className="text-[11px] text-slate-400 mt-4 text-center">
        Social sign-in (Google/Apple) is wired in the UI roadmap; this demo uses
        email + password. Sensitive details you add later are encrypted at rest.
      </p>
    </div>
  );
}
