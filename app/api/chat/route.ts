import { auth } from "@clerk/nextjs/server";
import { createOpenAI } from "@ai-sdk/openai";
import { convertToModelMessages, streamText } from "ai";
import type { UIMessage } from "ai";
import { z } from "zod";

function isUIMessage(val: unknown): val is UIMessage {
  if (typeof val !== "object" || val === null) return false;
  const msg = val as Record<string, unknown>;
  return (
    typeof msg.id === "string" &&
    ["user", "assistant", "system"].includes(msg.role as string) &&
    Array.isArray(msg.parts)
  );
}

const requestSchema = z.object({
  messages: z.array(z.custom<UIMessage>(isUIMessage)),
});

export async function POST(req: Request) {
  const { sessionClaims, has } = await auth();

  if (!sessionClaims) {
    return new Response("Unauthorized", { status: 401 });
  }

  if (!has({ feature: "facy_ai_chat" })) {
    return new Response("Pro subscription required", { status: 403 });
  }

  const body: unknown = await req.json();
  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return new Response("Invalid request body", { status: 400 });
  }

  const openai = createOpenAI({
    baseURL: "https://ai-gateway.vercel.sh/v1",
    apiKey: process.env.VERCEL_AI_GATEWAY_TOKEN,
  });

  const result = streamText({
    model: openai("openai/gpt-4o-mini"),
    system:
      "You are facy, an AI assistant on a social platform. Be helpful, concise, and conversational.",
    messages: await convertToModelMessages(parsed.data.messages),
    maxOutputTokens: 500,
  });

  return result.toUIMessageStreamResponse();
}
