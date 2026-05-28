import { v } from "convex/values";
import { action, mutation } from "./_generated/server";
import { internal, api } from "./_generated/api";
import { isProUser } from "./lib/auth";

export const triggerFacyReply = mutation({
  args: { postId: v.id("posts") },
  handler: async (ctx, args) => {
    if (!(await isProUser(ctx))) return;

    await ctx.scheduler.runAfter(0, internal.aiActions.generateReply, {
      postId: args.postId,
    });
  },
});

export const getSuggestions = action({
  args: { postId: v.id("posts") },
  handler: async (ctx, args): Promise<string[]> => {
    const user = await ctx.runQuery(api.users.getCurrentUser);
    if (!user || user.plan !== "pro") return [];
    return await ctx.runAction(internal.aiActions.generateSuggestions, {
      postId: args.postId,
    });
  },
});
