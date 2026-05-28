import { auth } from "@clerk/nextjs/server";
import { PricingTable } from "@clerk/nextjs";
import { redirect } from "next/navigation";
import Link from "next/link";

export default async function UpgradePage() {
  const { has } = await auth();
  if (has({ plan: "pro" })) redirect("/chat");

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-8 gap-8">
      <div className="text-center">
        <h1 className="text-4xl font-black mb-2">
          Upgrade to <span className="gradient-text">facy Pro</span>
        </h1>
        <p className="text-[var(--text-muted)] text-lg">
          Unlock the AI-powered social experience
        </p>
      </div>

      <div className="w-full max-w-3xl">
        <PricingTable />
      </div>

      <Link href="/" className="text-[var(--text-muted)] text-sm hover:text-white">
        ← Back to feed
      </Link>
    </div>
  );
}
