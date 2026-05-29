import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getCurrentUserOrThrow, toPublicUser } from "./lib/auth";
import { postCommentsAggregate, commentLikesAggregate } from "./aggregate";
import { insertNotification } from "./notifications";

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
    await postCommentsAggregate.insertIfDoesNotExist(ctx, {
      namespace: args.postId,
      key: null,
      id: commentId,
    });

    if (args.parentCommentId) {
      // Reply to a comment — notify the parent comment's author
      const parentComment = await ctx.db.get(args.parentCommentId);
      if (parentComment) {
        await insertNotification(ctx, {
          recipientId: parentComment.authorId,
          actorId: user._id,
          type: "reply_to_comment",
          postId: args.postId,
          commentId,
        });
      }
    } else {
      // Top-level comment — notify the post author
      const post = await ctx.db.get(args.postId);
      if (post) {
        await insertNotification(ctx, {
          recipientId: post.authorId,
          actorId: user._id,
          type: "comment_on_post",
          postId: args.postId,
          commentId,
        });
      }
    }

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
        const author = toPublicUser(await ctx.db.get(comment.authorId));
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
