import { redirect } from "next/navigation";
import { getConsumerSession } from "@/lib/consumer-auth";
import AuthForms from "./AuthForms";

export const dynamic = "force-dynamic";

export default async function AccountAuthPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  // Already signed in → go to the profile.
  if (await getConsumerSession()) redirect("/account/profile");
  const sp = await searchParams;
  const next = typeof sp.next === "string" ? sp.next : "";

  return (
    <div className="max-w-md mx-auto px-4 sm:px-6 py-12">
      <h1 className="text-2xl font-extrabold text-slate-900 text-center">
        Your Lake Pass account
      </h1>
      <p className="text-sm text-slate-500 text-center mt-1">
        Save your details once and book in seconds. Store your boating license,
        insurance, emergency contact and payment method securely.
      </p>
      {next && (
        <p className="text-xs text-cyan-700 text-center mt-2">
          Sign in to continue.
        </p>
      )}
      <AuthForms />
    </div>
  );
}
