import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getCurrentUserOrThrow, toPublicUser } from "./lib/auth";
import { followerCountAggregate, followingCountAggregate } from "./aggregate";
import { insertNotification } from "./notifications";
import { Id } from "./_generated/dataModel";

export const toggle = mutation({
  args: { followingId: v.id("users") },
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrThrow(ctx);

    const existing = await ctx.db
      .query("follows")
      .withIndex("by_follower_and_following", (q) =>
        q.eq("followerId", user._id).eq("followingId", args.followingId),
      )
      .unique();

    if (existing) {
      await ctx.db.delete(existing._id);
      await followerCountAggregate.deleteIfExists(ctx, {
        namespace: args.followingId,
        key: null,
        id: existing._id,
      });
      await followingCountAggregate.deleteIfExists(ctx, {
        namespace: user._id,
        key: null,
        id: existing._id,
      });
      return { following: false };
    } else {
      const followId = await ctx.db.insert("follows", {
        followerId: user._id,
        followingId: args.followingId,
      });
      await followerCountAggregate.insertIfDoesNotExist(ctx, {
        namespace: args.followingId,
        key: null,
        id: followId,
      });
      await followingCountAggregate.insertIfDoesNotExist(ctx, {
        namespace: user._id,
        key: null,
        id: followId,
      });
      await insertNotification(ctx, {
        recipientId: args.followingId,
        actorId: user._id,
        type: "new_follower",
      });
      return { following: true };
    }
  },
});

export const isFollowing = query({
  args: { followingId: v.id("users") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return false;
    const viewer = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!viewer) return false;
    const existing = await ctx.db
      .query("follows")
      .withIndex("by_follower_and_following", (q) =>
        q.eq("followerId", viewer._id).eq("followingId", args.followingId),
      )
      .unique();
    return existing !== null;
  },
});

export const counts = query({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    const followers = await followerCountAggregate.count(ctx, {
      namespace: args.userId,
    });
    const following = await followingCountAggregate.count(ctx, {
      namespace: args.userId,
    });
    return { followers, following };
  },
});

export const listFollowers = query({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    const follows = await ctx.db
      .query("follows")
      .withIndex("by_following", (q) => q.eq("followingId", args.userId))
      .take(100);
    return Promise.all(
      follows.map(async (f) => toPublicUser(await ctx.db.get(f.followerId))),
    );
  },
});

export const listFollowing = query({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    const follows = await ctx.db
      .query("follows")
      .withIndex("by_follower", (q) => q.eq("followerId", args.userId))
      .take(100);
    return Promise.all(
      follows.map(async (f) => toPublicUser(await ctx.db.get(f.followingId))),
    );
  },
});

export const suggestions = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];
    const viewer = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!viewer) return [];

    const alreadyFollowing = await ctx.db
      .query("follows")
      .withIndex("by_follower", (q) => q.eq("followerId", viewer._id))
      .take(500);
    const excludeIds = new Set<string>(alreadyFollowing.map((f) => f.followingId as string));
    excludeIds.add(viewer._id as string);

    const recentUsers = await ctx.db.query("users").order("desc").take(50);
    return recentUsers
      .filter((u) => !excludeIds.has(u._id as string))
      .slice(0, 6)
      .map((u) => toPublicUser(u)!);
  },
});

export const getFollowingIds = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [] as Id<"users">[];
    const viewer = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!viewer) return [] as Id<"users">[];
    const follows = await ctx.db
      .query("follows")
      .withIndex("by_follower", (q) => q.eq("followerId", viewer._id))
      .take(200);
    return follows.map((f) => f.followingId);
  },
});
