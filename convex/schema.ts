import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  users: defineTable({
    clerkId: v.string(),
    email: v.string(),
    firstName: v.optional(v.string()),
    lastName: v.optional(v.string()),
    imageUrl: v.optional(v.string()),
    plan: v.optional(v.union(v.literal("free"), v.literal("pro"))),
    searchName: v.optional(v.string()),
  })
    .index("by_clerk_id", ["clerkId"])
    .searchIndex("search_by_name", { searchField: "searchName" }),

  posts: defineTable({
    authorId: v.id("users"),
    text: v.string(),
    imageId: v.optional(v.id("_storage")),
  }).index("by_author_id", ["authorId"]),

  comments: defineTable({
    postId: v.id("posts"),
    authorId: v.id("users"),
    text: v.string(),
    parentCommentId: v.optional(v.id("comments")),
  })
    .index("by_post_id", ["postId"])
    .index("by_parent_comment_id", ["parentCommentId"]),

  likes: defineTable({
    authorId: v.id("users"),
    targetId: v.union(v.id("posts"), v.id("comments")),
    targetType: v.union(v.literal("post"), v.literal("comment")),
  })
    .index("by_author_and_target", ["authorId", "targetId"])
    .index("by_target", ["targetId"]),

  bookmarks: defineTable({
    userId: v.id("users"),
    postId: v.id("posts"),
  })
    .index("by_user_and_post", ["userId", "postId"])
    .index("by_user", ["userId"]),

  notifications: defineTable({
    recipientId: v.id("users"),
    actorId: v.id("users"),
    type: v.union(
      v.literal("like_post"),
      v.literal("like_comment"),
      v.literal("comment_on_post"),
      v.literal("reply_to_comment"),
      v.literal("new_follower"),
    ),
    postId: v.optional(v.id("posts")),
    commentId: v.optional(v.id("comments")),
    read: v.boolean(),
  })
    .index("by_recipient", ["recipientId"])
    .index("by_recipient_and_read", ["recipientId", "read"]),

  follows: defineTable({
    followerId: v.id("users"),
    followingId: v.id("users"),
  })
    .index("by_follower", ["followerId"])
    .index("by_following", ["followingId"])
    .index("by_follower_and_following", ["followerId", "followingId"]),
});
