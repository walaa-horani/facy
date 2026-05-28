
import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { Webhook } from "svix";
import { internal } from "./_generated/api";

const http = httpRouter();

http.route({
  path: "/clerk-webhook",
  method: "POST",
  handler: httpAction(async (ctx, req) => {
    const webhookSecret = process.env.CLERK_WEBHOOK_SIGNING_SECRET;
    if (!webhookSecret) {
      return new Response("Missing CLERK_WEBHOOK_SIGNING_SECRET", {
        status: 500,
      });
    }

    const svixId = req.headers.get("svix-id");
    const svixTimestamp = req.headers.get("svix-timestamp");
    const svixSignature = req.headers.get("svix-signature");

    if (!svixId || !svixTimestamp || !svixSignature) {
      return new Response("Missing svix headers", { status: 400 });
    }

    const body = await req.text();
    const wh = new Webhook(webhookSecret);

    let evt: { type: string; data: Record<string, unknown> };
    try {
      evt = wh.verify(body, {
        "svix-id": svixId,
        "svix-timestamp": svixTimestamp,
        "svix-signature": svixSignature,
      }) as typeof evt;
    } catch (err) {
      console.error("Webhook verification failed:", err);
      return new Response("Verification failed", { status: 400 });
    }

    if (evt.type === "user.created" || evt.type === "user.updated") {
      const data = evt.data as {
        id: string;
        email_addresses: Array<{ email_address: string }>;
        first_name: string | null;
        last_name: string | null;
        image_url: string | null;
      };
      await ctx.runMutation(internal.users.upsertFromClerk, {
        clerkId: data.id,
        email: data.email_addresses[0]?.email_address ?? "",
        firstName: data.first_name ?? undefined,
        lastName: data.last_name ?? undefined,
        imageUrl: data.image_url ?? undefined,
      });
    }

    if (evt.type === "user.deleted") {
      const data = evt.data as { id: string };
      await ctx.runMutation(internal.users.deleteFromClerk, {
        clerkId: data.id,
      });
    }

    if (
      evt.type === "subscription.active" ||
      evt.type === "subscription.created" ||
      evt.type === "subscription.updated" ||
      evt.type === "subscriptionItem.canceled" ||
      evt.type === "subscription.pastDue"
    ) {
      const data = evt.data as {
        status: string;
        payer: { user_id: string };
        items: Array<{ status: string; plan: { slug: string } }>;
      };

      const clerkId = data.payer?.user_id;
      if (!clerkId) {
        console.error(`[billing] ${evt.type} missing payer.user_id`);
        return new Response("OK", { status: 200 });
      }

      // Find the active item's plan slug
      const activeItem = data.items?.find((item) => item.status === "active");
      const planSlug = activeItem?.plan?.slug ?? "free_user";
      const isPro = planSlug === "pro" && data.status === "active";

      await ctx.runMutation(internal.users.updatePlan, {
        clerkId,
        plan: isPro ? "pro" : "free",
      });
    }

    return new Response("OK", { status: 200 });
  }),
});

export default http;
