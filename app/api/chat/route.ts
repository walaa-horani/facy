import { auth } from "@clerk/nextjs/server";
import { createOpenAI } from "@ai-sdk/openai";
import { streamText } from "ai";
import { z } from "zod";

const messagesSchema = z.array(
  z.object({
    role: z.enum(["user", "assistant"]),
    content: z.string(),
  }),
);

export async function POST(req: Request) {
  const { sessionClaims } = await auth();

  if (!sessionClaims) {
    return new Response("Unauthorized", { status: 401 });
  }

  const plan = (sessionClaims.metadata as Record<string, unknown> | undefined)
    ?.plan;
  if (plan !== "pro") {
    return new Response("Pro subscription required", { status: 403 });
  }

  const body: unknown = await req.json();
  const parsed = z.object({ messages: messagesSchema }).safeParse(body);
  if (!parsed.success) {
    return new Response("Invalid request body", { status: 400 });
  }

  const openai = createOpenAI({ apiKey: process.env.OPENAI_API_KEY });

  const result = streamText({
    model: openai("gpt-4o-mini"),
    system:
      "You are facy, an AI assistant on a social platform. Be helpful, concise, and conversational.",
    messages: parsed.data.messages,
    maxTokens: 500,
  });

  return result.toDataStreamResponse();
}
