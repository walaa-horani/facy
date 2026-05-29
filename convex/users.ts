import { v } from "convex/values";
import { internalMutation, mutation, query } from "./_generated/server";
import { getCurrentUserOrThrow, toPublicUser } from "./lib/auth";

export const updatePlan = internalMutation({
  args: {
    clerkId: v.string(),
    plan: v.union(v.literal("free"), v.literal("pro"), v.null()),
  },
  handler: async (ctx, args) => {
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", args.clerkId))
      .unique();
    if (!user) return;
    await ctx.db.patch(user._id, {
      plan: args.plan === null ? undefined : args.plan,
    });
  },
});

export const upsertFromClerk = internalMutation({
  args: {
    clerkId: v.string(),
    email: v.string(),
    firstName: v.optional(v.string()),
    lastName: v.optional(v.string()),
    imageUrl: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const searchName = [args.firstName, args.lastName].filter(Boolean).join(" ") || args.email;
    const existing = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", args.clerkId))
      .unique();

    if (existing) {
      await ctx.db.patch(existing._id, {
        email: args.email,
        firstName: args.firstName,
        lastName: args.lastName,
        imageUrl: args.imageUrl,
        searchName,
      });
    } else {
      await ctx.db.insert("users", {
        clerkId: args.clerkId,
        email: args.email,
        firstName: args.firstName,
        lastName: args.lastName,
        imageUrl: args.imageUrl,
        searchName,
      });
    }
  },
});

export const deleteFromClerk = internalMutation({
  args: { clerkId: v.string() },
  handler: async (ctx, args) => {
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", args.clerkId))
      .unique();

    if (user) {
      await ctx.db.delete(user._id);
    }
  },
});

export const backfillSearchNames = mutation({
  args: {},
  handler: async (ctx) => {
    const users = await ctx.db.query("users").take(1000);
    let count = 0;
    for (const user of users) {
      if (!user.searchName) {
        const searchName =
          [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email;
        await ctx.db.patch(user._id, { searchName });
        count++;
      }
    }
    return { patched: count };
  },
});

export const getCurrentUser = query({
  args: {},
  handler: async (ctx) => {
    try {
      return await getCurrentUserOrThrow(ctx);
    } catch {
      return null;
    }
  },
});

export const getById = query({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    return toPublicUser(await ctx.db.get(args.userId));
  },
});

export const search = query({
  args: { query: v.string() },
  handler: async (ctx, args) => {
    const q = args.query.trim();
    if (!q) return [];
    const results = await ctx.db
      .query("users")
      .withSearchIndex("search_by_name", (s) => s.search("searchName", q))
      .take(20);
    return results.map((u) => toPublicUser(u)!);
  },
});

export const getByClerkId = query({
  args: { clerkId: v.string() },
  handler: async (ctx, args) => {
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", args.clerkId))
      .unique();
    const publicUser = toPublicUser(user);
    if (!publicUser || !user) return null;
    // Only expose the email to the profile owner, never to other viewers.
    const identity = await ctx.auth.getUserIdentity();
    const isSelf = identity?.subject === user.clerkId;
    return { ...publicUser, email: isSelf ? user.email : undefined };
  },
});
