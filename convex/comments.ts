import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getCurrentUserOrThrow } from "./lib/auth";
import { postCommentsAggregate, commentLikesAggregate } from "./aggregate";

export const create = mutation({
  args: {
    postId: v.id("posts"),
    text: v.string(),
    parentCommentId: v.optional(v.id("comments")),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrThrow(ctx);
    const commentId = await ctx.db.insert("comments", {
      postId: args.postId,
      authorId: user._id,
      text: args.text,
      parentCommentId: args.parentCommentId,
    });
    await commentLikesAggregate.insertIfDoesNotExist(ctx, {
      namespace: commentId,
      key: null,
      id: commentId,
    });
    await postCommentsAggregate.insertIfDoesNotExist(ctx, {
      namespace: args.postId,
      key: null,
      id: commentId,
    });
    return commentId;
  },
});

export const listByPost = query({
  args: { postId: v.id("posts") },
  handler: async (ctx, args) => {
    const comments = await ctx.db
      .query("comments")
      .withIndex("by_post_id", (q) => q.eq("postId", args.postId))
      .order("asc")
      .take(200);

    const identity = await ctx.auth.getUserIdentity();
    let viewer = null;
    if (identity) {
      viewer = await ctx.db
        .query("users")
        .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
        .unique();
    }

    return Promise.all(
      comments.map(async (comment) => {
        const author = await ctx.db.get(comment.authorId);
        const likeCount = await commentLikesAggregate.count(ctx, {
          namespace: comment._id,
        });
        let viewerLiked = false;
        if (viewer) {
          const existing = await ctx.db
            .query("likes")
            .withIndex("by_author_and_target", (q) =>
              q.eq("authorId", viewer!._id).eq("targetId", comment._id),
            )
            .unique();
          viewerLiked = existing !== null;
        }
        return { ...comment, author, likeCount, viewerLiked };
      }),
    );
  },
});
