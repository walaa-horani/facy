import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getCurrentUserOrThrow, toPublicUser } from "./lib/auth";
import { MutationCtx } from "./_generated/server";
import { Id } from "./_generated/dataModel";

// Helper called inline from other mutations (same transaction, no ctx.runMutation needed)
export async function insertNotification(
  ctx: MutationCtx,
  args: {
    recipientId: Id<"users">;
    actorId: Id<"users">;
    type: "like_post" | "like_comment" | "comment_on_post" | "reply_to_comment" | "new_follower";
    postId?: Id<"posts">;
    commentId?: Id<"comments">;
  },
) {
  if (args.recipientId === args.actorId) return; // no self-notifications
  await ctx.db.insert("notifications", { ...args, read: false });
}

export const listForViewer = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];
    const viewer = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!viewer) return [];

    const notifications = await ctx.db
      .query("notifications")
      .withIndex("by_recipient", (q) => q.eq("recipientId", viewer._id))
      .order("desc")
      .take(50);

    return Promise.all(
      notifications.map(async (n) => {
        const actor = toPublicUser(await ctx.db.get(n.actorId));
        return { ...n, actor };
      }),
    );
  },
});

export const unreadCount = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return 0;
    const viewer = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!viewer) return 0;

    const unread = await ctx.db
      .query("notifications")
      .withIndex("by_recipient_and_read", (q) =>
        q.eq("recipientId", viewer._id).eq("read", false),
      )
      .take(100);
    return unread.length;
  },
});

export const markAllRead = mutation({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUserOrThrow(ctx);
    const unread = await ctx.db
      .query("notifications")
      .withIndex("by_recipient_and_read", (q) =>
        q.eq("recipientId", user._id).eq("read", false),
      )
      .take(100);
    await Promise.all(unread.map((n) => ctx.db.patch(n._id, { read: true })));
  },
});

export const markRead = mutation({
  args: { notificationId: v.id("notifications") },
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrThrow(ctx);
    const notification = await ctx.db.get(args.notificationId);
    if (!notification || notification.recipientId !== user._id) {
      throw new Error("Notification not found");
    }
    await ctx.db.patch(args.notificationId, { read: true });
  },
});
