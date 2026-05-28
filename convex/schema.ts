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
  }).index("by_clerk_id", ["clerkId"]),

  posts: defineTable({
    authorId: v.id("users"),
    text: v.string(),
    imageId: v.optional(v.id("_storage")),
  }),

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
});
