import { v } from "convex/values";
import { mutation } from "./_generated/server";
import { getCurrentUserOrThrow } from "./lib/auth";
import { postLikesAggregate, commentLikesAggregate } from "./aggregate";
import { Id } from "./_generated/dataModel";

export const toggle = mutation({
  args: {
    targetId: v.union(v.id("posts"), v.id("comments")),
    targetType: v.union(v.literal("post"), v.literal("comment")),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrThrow(ctx);

    const existing = await ctx.db
      .query("likes")
      .withIndex("by_author_and_target", (q) =>
        q.eq("authorId", user._id).eq("targetId", args.targetId),
      )
      .unique();

    if (existing) {
      await ctx.db.delete(existing._id);
      if (args.targetType === "post") {
        await postLikesAggregate.deleteIfExists(ctx, {
          namespace: args.targetId as Id<"posts">,
          key: null,
          id: existing._id,
        });
      } else {
        await commentLikesAggregate.deleteIfExists(ctx, {
          namespace: args.targetId as Id<"comments">,
          key: null,
          id: existing._id,
        });
      }
      return { liked: false };
    } else {
      const likeId = await ctx.db.insert("likes", {
        authorId: user._id,
        targetId: args.targetId,
        targetType: args.targetType,
      });
      if (args.targetType === "post") {
        await postLikesAggregate.insertIfDoesNotExist(ctx, {
          namespace: args.targetId as Id<"posts">,
          key: null,
          id: likeId,
        });
      } else {
        await commentLikesAggregate.insertIfDoesNotExist(ctx, {
          namespace: args.targetId as Id<"comments">,
          key: null,
          id: likeId,
        });
      }
      return { liked: true };
    }
  },
});
