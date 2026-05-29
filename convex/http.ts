
import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { Webhook } from "svix";
import { internal } from "./_generated/api";
import type { WebhookEvent } from "@clerk/backend";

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

    let evt: WebhookEvent;
    try {
      // wh.verify() cryptographically validates this payload came from Clerk;
      // the single cast to WebhookEvent is safe after that guarantee.
      evt = wh.verify(body, {
        "svix-id": svixId,
        "svix-timestamp": svixTimestamp,
        "svix-signature": svixSignature,
      }) as WebhookEvent;
    } catch (err) {
      console.error("Webhook verification failed:", err);
      return new Response("Verification failed", { status: 400 });
    }

    if (evt.type === "user.created" || evt.type === "user.updated") {
      // evt.data is UserJSON — narrowed by discriminated union
      const data = evt.data;
      await ctx.runMutation(internal.users.upsertFromClerk, {
        clerkId: data.id,
        email: data.email_addresses[0]?.email_address ?? "",
        firstName: data.first_name ?? undefined,
        lastName: data.last_name ?? undefined,
        imageUrl: data.image_url || undefined,
      });
    }

    if (evt.type === "user.deleted") {
      // evt.data is UserDeletedJSON; id is optional per Clerk's type
      const clerkId = evt.data.id;
      if (!clerkId) {
        console.error("[user.deleted] Missing id in payload");
        return new Response("OK", { status: 200 });
      }
      await ctx.runMutation(internal.users.deleteFromClerk, { clerkId });
    }

    if (
      evt.type === "subscription.active" ||
      evt.type === "subscription.created" ||
      evt.type === "subscription.updated" ||
      evt.type === "subscription.pastDue"
    ) {
      // evt.data is BillingSubscriptionWebhookEventJSON
      const data = evt.data;
      const clerkId = data.payer.user_id;
      if (!clerkId) {
        console.error(`[billing] ${evt.type} missing payer.user_id`);
        return new Response("OK", { status: 200 });
      }
      const activeItem = data.items.find((item) => item.status === "active");
      const planSlug = activeItem?.plan?.slug ?? "free_user";
      const isPro = planSlug === "pro" && data.status === "active";
      await ctx.runMutation(internal.users.updatePlan, {
        clerkId,
        plan: isPro ? "pro" : "free",
      });
    }

    if (evt.type === "subscriptionItem.canceled") {
      // evt.data is BillingSubscriptionItemWebhookEventJSON — different shape from
      // subscription events: payer is optional and there is no items array
      const clerkId = evt.data.payer?.user_id;
      if (!clerkId) {
        console.error("[billing] subscriptionItem.canceled missing payer.user_id");
        return new Response("OK", { status: 200 });
      }
      await ctx.runMutation(internal.users.updatePlan, {
        clerkId,
        plan: "free",
      });
    }

    return new Response("OK", { status: 200 });
  }),
});

export default http;
