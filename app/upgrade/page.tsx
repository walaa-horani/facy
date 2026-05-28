import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Check, Sparkles } from "lucide-react";

export default async function UpgradePage() {
  const { sessionClaims } = await auth();
  const plan = (sessionClaims?.metadata as Record<string, unknown> | undefined)
    ?.plan;
  if (plan === "pro") redirect("/chat");

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-8 gap-12">
      <div className="text-center">
        <h1 className="text-4xl font-black mb-2">
          Upgrade to{" "}
          <span className="gradient-text">facy Pro</span>
        </h1>
        <p className="text-[var(--text-muted)] text-lg">
          Unlock the AI-powered social experience
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-2xl">
        {/* Free tier */}
        <div className="border border-[var(--border)] rounded-2xl p-6 bg-[var(--bg-card)]">
          <h2 className="font-bold text-xl mb-1">Free</h2>
          <p className="text-3xl font-black mb-4">$0</p>
          <ul className="space-y-2 text-sm text-[var(--text-muted)]">
            {[
              "Post text & images",
              "Like & comment",
              "Bookmarks",
              "Infinite feed",
            ].map((f) => (
              <li key={f} className="flex items-center gap-2">
                <Check size={16} className="text-purple-400" /> {f}
              </li>
            ))}
          </ul>
        </div>

        {/* Pro tier */}
        <div className="border border-purple-500 rounded-2xl p-6 bg-[var(--bg-card)] relative overflow-hidden">
          <div className="absolute top-0 right-0 gradient-bg text-white text-xs font-bold px-3 py-1 rounded-bl-xl">
            PRO
          </div>
          <h2 className="font-bold text-xl mb-1 gradient-text">Pro</h2>
          <p className="text-3xl font-black mb-4">
            $9
            <span className="text-base font-normal text-[var(--text-muted)]">
              /mo
            </span>
          </p>
          <ul className="space-y-2 text-sm mb-6">
            {[
              "Everything in Free",
              "1-on-1 facy AI chat",
              "@facy mentions in threads",
              "Powered by GPT-4o-mini",
            ].map((f) => (
              <li key={f} className="flex items-center gap-2">
                <Sparkles size={16} className="text-purple-400" /> {f}
              </li>
            ))}
          </ul>
          {/* Replace href with your Clerk Billing checkout URL from the Clerk Dashboard */}
          <a
            href="https://billing.clerk.com/checkout"
            className="gradient-bg text-white w-full py-3 rounded-full font-bold text-sm text-center block hover:opacity-90 transition-opacity"
          >
            Upgrade to Pro
          </a>
        </div>
      </div>

      <Link href="/" className="text-[var(--text-muted)] text-sm hover:text-white">
        ← Back to feed
      </Link>
    </div>
  );
}
