import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { paginationOptsValidator } from "convex/server";
import { getCurrentUserOrThrow } from "./lib/auth";
import { postLikesAggregate, postCommentsAggregate } from "./aggregate";

export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await getCurrentUserOrThrow(ctx);
    return await ctx.storage.generateUploadUrl();
  },
});

export const create = mutation({
  args: {
    text: v.string(),
    imageId: v.optional(v.id("_storage")),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrThrow(ctx);
    return await ctx.db.insert("posts", {
      authorId: user._id,
      text: args.text,
      imageId: args.imageId,
    });
  },
});

export const list = query({
  args: { paginationOpts: paginationOptsValidator },
  handler: async (ctx, args) => {
    const paginatedPosts = await ctx.db
      .query("posts")
      .order("desc")
      .paginate(args.paginationOpts);

    const identity = await ctx.auth.getUserIdentity();
    let viewer = null;
    if (identity) {
      viewer = await ctx.db
        .query("users")
        .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
        .unique();
    }

    const postsWithMeta = await Promise.all(
      paginatedPosts.page.map(async (post) => {
        const author = await ctx.db.get(post.authorId);
        const imageUrl = post.imageId
          ? await ctx.storage.getUrl(post.imageId)
          : null;
        const likeCount = await postLikesAggregate.count(ctx, {
          namespace: post._id,
        });
        const commentCount = await postCommentsAggregate.count(ctx, {
          namespace: post._id,
        });

        let viewerLiked = false;
        if (viewer) {
          const existing = await ctx.db
            .query("likes")
            .withIndex("by_author_and_target", (q) =>
              q.eq("authorId", viewer!._id).eq("targetId", post._id),
            )
            .unique();
          viewerLiked = existing !== null;
        }

        return { ...post, author, imageUrl, likeCount, commentCount, viewerLiked };
      }),
    );

    return { ...paginatedPosts, page: postsWithMeta };
  },
});

export const getById = query({
  args: { postId: v.id("posts") },
  handler: async (ctx, args) => {
    const post = await ctx.db.get(args.postId);
    if (!post) return null;
    const author = await ctx.db.get(post.authorId);
    const imageUrl = post.imageId
      ? await ctx.storage.getUrl(post.imageId)
      : null;
    const likeCount = await postLikesAggregate.count(ctx, {
      namespace: post._id,
    });
    const commentCount = await postCommentsAggregate.count(ctx, {
      namespace: post._id,
    });

    let viewerLiked = false;
    const identity = await ctx.auth.getUserIdentity();
    if (identity) {
      const viewer = await ctx.db
        .query("users")
        .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
        .unique();
      if (viewer) {
        const existing = await ctx.db
          .query("likes")
          .withIndex("by_author_and_target", (q) =>
            q.eq("authorId", viewer._id).eq("targetId", post._id),
          )
          .unique();
        viewerLiked = existing !== null;
      }
    }

    return { ...post, author, imageUrl, likeCount, commentCount, viewerLiked };
  },
});

export const remove = mutation({
  args: { postId: v.id("posts") },
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrThrow(ctx);
    const post = await ctx.db.get(args.postId);
    if (!post) throw new Error("Post not found");
    if (post.authorId !== user._id) throw new Error("Not your post");
    await ctx.db.delete(args.postId);
  },
});

export const getByUser = query({
  args: { userId: v.id("users"), paginationOpts: paginationOptsValidator },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("posts")
      .filter((q) => q.eq(q.field("authorId"), args.userId))
      .order("desc")
      .paginate(args.paginationOpts);
  },
});
