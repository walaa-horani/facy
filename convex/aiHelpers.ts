import { v } from "convex/values";
import { internalMutation, internalQuery } from "./_generated/server";

export const fetchPostForContext = internalQuery({
  args: { postId: v.id("posts") },
  handler: async (ctx, args) => {
    const post = await ctx.db.get(args.postId);
    if (!post) return null;

    const comments = await ctx.db
      .query("comments")
      .withIndex("by_post_id", (q) => q.eq("postId", args.postId))
      .order("asc")
      .take(50);

    const commentsWithAuthors = await Promise.all(
      comments.map(async (c) => {
        const author = await ctx.db.get(c.authorId);
        const authorName =
          [author?.firstName, author?.lastName].filter(Boolean).join(" ") ||
          "Someone";
        return { authorName, text: c.text };
      }),
    );

    return { text: post.text, comments: commentsWithAuthors };
  },
});

export const writeFacyComment = internalMutation({
  args: { postId: v.id("posts"), text: v.string() },
  handler: async (ctx, args) => {
    const facyUser = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", "system_facy"))
      .unique();
    if (!facyUser) {
      console.error(
        "System facy user not seeded. Run internal.ai.seedFacyUser.",
      );
      return;
    }
    await ctx.db.insert("comments", {
      postId: args.postId,
      authorId: facyUser._id,
      text: args.text,
    });
  },
});
