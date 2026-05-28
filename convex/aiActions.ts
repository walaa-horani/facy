"use node";

import { v } from "convex/values";
import { internalAction } from "./_generated/server";
import { internal } from "./_generated/api";
import { createOpenAI } from "@ai-sdk/openai";
import { generateText } from "ai";
import { z } from "zod";

const replySchema = z.object({
  text: z.string().min(1).max(500),
});

export const generateReply = internalAction({
  args: { postId: v.id("posts") },
  handler: async (ctx, args) => {
    const openaiApiKey = process.env.OPENAI_API_KEY;
    if (!openaiApiKey) {
      console.error("OPENAI_API_KEY not set in Convex environment variables");
      return;
    }

    const post: { text: string; comments: Array<{ authorName: string; text: string }> } | null =
      await ctx.runQuery(internal.aiHelpers.fetchPostForContext, {
        postId: args.postId,
      });
    if (!post) return;

    const openai = createOpenAI({ apiKey: openaiApiKey });

    const contextLines = post.comments
      .map((c) => `${c.authorName}: ${c.text}`)
      .join("\n");

    const prompt = `You are facy, a helpful and witty AI on a social platform.

Post: "${post.text}"
${contextLines ? `\nThread:\n${contextLines}` : ""}

Reply helpfully and concisely (max 280 chars). Be conversational.`;

    const { text: rawText } = await generateText({
      model: openai("gpt-4o-mini"),
      prompt,
      maxOutputTokens: 150,
    });

    const parsed = replySchema.safeParse({ text: rawText.trim() });
    if (!parsed.success) {
      console.error("AI response validation failed:", parsed.error);
      return;
    }

    await ctx.runMutation(internal.aiHelpers.writeFacyComment, {
      postId: args.postId,
      text: `✨ ${parsed.data.text}`,
    });
  },
});
