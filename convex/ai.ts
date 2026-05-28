import { v } from "convex/values";
import { internalMutation, mutation } from "./_generated/server";
import { internal } from "./_generated/api";
import { getCurrentUserOrThrow, isPro } from "./lib/auth";

export const seedFacyUser = internalMutation({
  args: {},
  handler: async (ctx) => {
    const existing = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", "system_facy"))
      .unique();
    if (existing) return existing._id;
    return await ctx.db.insert("users", {
      clerkId: "system_facy",
      email: "facy@system.internal",
      firstName: "facy",
      lastName: "AI",
    });
  },
});

export const triggerFacyReply = mutation({
  args: { postId: v.id("posts") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return;
    if (!isPro(identity)) return;

    await ctx.scheduler.runAfter(0, internal.aiActions.generateReply, {
      postId: args.postId,
    });
  },
});
