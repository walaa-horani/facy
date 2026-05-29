import { MutationCtx, QueryCtx } from "../_generated/server";
import { Doc } from "../_generated/dataModel";

/**
 * Fields of a user that are safe to expose to other clients. Deliberately omits
 * `email` (PII) — only public profile data and the `clerkId` used for routing.
 */
export type PublicUser = Pick<
  Doc<"users">,
  "_id" | "_creationTime" | "clerkId" | "firstName" | "lastName" | "imageUrl"
>;

export function toPublicUser(user: Doc<"users"> | null): PublicUser | null {
  if (!user) return null;
  const { _id, _creationTime, clerkId, firstName, lastName, imageUrl } = user;
  return { _id, _creationTime, clerkId, firstName, lastName, imageUrl };
}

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
