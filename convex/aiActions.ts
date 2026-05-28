"use node";

import { v } from "convex/values";
import { internalAction } from "./_generated/server";
import { internal } from "./_generated/api";
import { createOpenAI } from "@ai-sdk/openai";
import { generateText } from "ai";

// Convex actions run outside Vercel, so we point @ai-sdk/openai at the
// Vercel AI Gateway base URL manually using the same token.
function createGatewayClient() {
  const apiKey = process.env.VERCEL_AI_GATEWAY_TOKEN;
  if (apiKey) {
    return createOpenAI({
      baseURL: "https://ai-gateway.vercel.sh/v1",
      apiKey,
    });
  }
  return createOpenAI({ apiKey: process.env.OPENAI_API_KEY });
}
import { z } from "zod";

const replySchema = z.object({
  text: z.string().min(1).max(500),
});

const suggestionsSchema = z.object({
  suggestions: z.array(z.string().min(1).max(280)).length(3),
});

export const generateReply = internalAction({
  args: { postId: v.id("posts") },
  handler: async (ctx, args) => {
    const post: { text: string; comments: Array<{ authorName: string; text: string }> } | null =
      await ctx.runQuery(internal.aiHelpers.fetchPostForContext, {
        postId: args.postId,
      });
    if (!post) return;

    const openai = createGatewayClient();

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

export const generateSuggestions = internalAction({
  args: { postId: v.id("posts") },
  handler: async (ctx, args): Promise<string[]> => {
    const post: { text: string; comments: Array<{ authorName: string; text: string }> } | null =
      await ctx.runQuery(internal.aiHelpers.fetchPostForContext, {
        postId: args.postId,
      });
    if (!post) return [];

    const openai = createGatewayClient();

    const contextLines = post.comments
      .map((c) => `${c.authorName}: ${c.text}`)
      .join("\n");

    const prompt = `You are facy, a helpful and witty AI on a social platform.

Post: "${post.text}"
${contextLines ? `\nThread:\n${contextLines}` : ""}

Generate exactly 3 short, distinct reply options (each max 180 chars) that the user could post in this thread.
Respond ONLY with a JSON object: {"suggestions": ["option1", "option2", "option3"]}`;

    const { text: rawText } = await generateText({
      model: openai("gpt-4o-mini"),
      prompt,
      maxOutputTokens: 200,
    });

    try {
      const jsonMatch = rawText.match(/\{[\s\S]*\}/);
      if (!jsonMatch) return [];
      const parsed = suggestionsSchema.safeParse(JSON.parse(jsonMatch[0]));
      if (!parsed.success) return [];
      return parsed.data.suggestions;
    } catch {
      return [];
    }
  },
});
