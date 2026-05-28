import { MutationCtx, QueryCtx } from "../_generated/server";

export async function getCurrentUserOrThrow(ctx: QueryCtx | MutationCtx) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) throw new Error("Not authenticated");
  const user = await ctx.db
    .query("users")
    .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
    .unique();
  if (!user) throw new Error("User not found in database");
  return user;
}

export async function isProUser(ctx: QueryCtx | MutationCtx): Promise<boolean> {
  try {
    const user = await getCurrentUserOrThrow(ctx);
    return user.plan === "pro";
  } catch {
    return false;
  }
}

export function isPro(identity: { [key: string]: unknown }): boolean {
  // Clerk Billing: active plans stored under "o.mef" (member entitlement features) or "o.sub"
  const o = identity["o"];
  if (typeof o === "object" && o !== null) {
    const obj = o as Record<string, unknown>;
    // Check plan key
    const sub = obj["sub"];
    if (typeof sub === "string" && sub === "pro") return true;
    if (Array.isArray(sub) && sub.includes("pro")) return true;
    // Check feature keys
    const fms = obj["fms"];
    if (Array.isArray(fms) && (fms.includes("facy_ai_chat") || fms.includes("facy_mentions"))) return true;
  }
  // Fallback: publicMetadata.plan for manual test overrides
  const metadata = identity["publicMetadata"];
  if (typeof metadata === "object" && metadata !== null) {
    return (metadata as Record<string, unknown>)["plan"] === "pro";
  }
  return false;
}
