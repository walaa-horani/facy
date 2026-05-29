import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { paginationOptsValidator } from "convex/server";
import { getCurrentUserOrThrow, toPublicUser } from "./lib/auth";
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
        const author = toPublicUser(await ctx.db.get(post.authorId));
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
    const author = toPublicUser(await ctx.db.get(post.authorId));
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

export const listFollowingFeed = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];
    const viewer = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!viewer) return [];

    const follows = await ctx.db
      .query("follows")
      .withIndex("by_follower", (q) => q.eq("followerId", viewer._id))
      .take(100);

    if (follows.length === 0) return [];

    const perAuthorPosts = await Promise.all(
      follows.map((f) =>
        ctx.db
          .query("posts")
          .withIndex("by_author_id", (q) => q.eq("authorId", f.followingId))
          .order("desc")
          .take(5),
      ),
    );

    const allPosts = perAuthorPosts.flat();
    allPosts.sort((a, b) => b._creationTime - a._creationTime);
    const page = allPosts.slice(0, 50);

    return Promise.all(
      page.map(async (post) => {
        const author = toPublicUser(await ctx.db.get(post.authorId));
        const imageUrl = post.imageId ? await ctx.storage.getUrl(post.imageId) : null;
        const likeCount = await postLikesAggregate.count(ctx, { namespace: post._id });
        const commentCount = await postCommentsAggregate.count(ctx, { namespace: post._id });
        const existing = await ctx.db
          .query("likes")
          .withIndex("by_author_and_target", (q) =>
            q.eq("authorId", viewer._id).eq("targetId", post._id),
          )
          .unique();
        return {
          ...post,
          author,
          imageUrl,
          likeCount,
          commentCount,
          viewerLiked: existing !== null,
        };
      }),
    );
  },
});

export const getByUser = query({
  args: { userId: v.id("users"), paginationOpts: paginationOptsValidator },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    const viewer = identity
      ? await ctx.db
          .query("users")
          .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
          .unique()
      : null;

    const page = await ctx.db
      .query("posts")
      .withIndex("by_author_id", (q) => q.eq("authorId", args.userId))
      .order("desc")
      .paginate(args.paginationOpts);

    const enriched = await Promise.all(
      page.page.map(async (post) => {
        const author = toPublicUser(await ctx.db.get(post.authorId));
        const imageUrl = post.imageId ? await ctx.storage.getUrl(post.imageId) : null;
        const likeCount = await postLikesAggregate.count(ctx, { namespace: post._id });
        const commentCount = await postCommentsAggregate.count(ctx, { namespace: post._id });
        const viewerLiked = viewer
          ? (await ctx.db
              .query("likes")
              .withIndex("by_author_and_target", (q) =>
                q.eq("authorId", viewer._id).eq("targetId", post._id),
              )
              .unique()) !== null
          : false;
        return { ...post, author, imageUrl, likeCount, commentCount, viewerLiked };
      }),
    );

    return { ...page, page: enriched };
  },
});
