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

export function isPro(identity: { [key: string]: unknown }): boolean {
  const metadata = identity["publicMetadata"];
  if (typeof metadata === "object" && metadata !== null) {
    return (metadata as Record<string, unknown>)["plan"] === "pro";
  }
  return false;
}
