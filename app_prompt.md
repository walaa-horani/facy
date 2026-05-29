# Project Specification: Building "facy" (AI-Native Social Platform)

## Context & Current Progress
We are building an AI-native social media platform (a Twitter/X clone) called **facy**. 
As seen in our existing project directory, the absolute foundational workspace has already been successfully initialized:
* **Next.js** (App Router structure) is set up.
* **Clerk Authentication** is integrated.
* **Convex Backend** is fully configured and active locally (`Convex functions ready!`).

Your task is to implement the application's features step-by-step, building directly on top of this current setup.

---

## 1. Core Social Features (Free Tier)
Every user who signs up automatically enters the free tier and should have access to the following capabilities:

* **Text & Image Posts:** Users must be able to publish text messages and optionally attach images to them.
* **Interactive Conversation Threads:** 
  * Users can like posts.
  * Users can add comments to posts to create multi-level discussion threads.
  * Users can like individual comments within a thread.
* **Personal Bookmarks:** A dedicated system allowing users to save posts to their private profile/library.
* **High-Performance Scalability (Convex Aggregate):** To ensure the application remains blazing fast even under a heavy load of millions of users, all counts (such as post likes, comment totals, and user metrics) must be handled in a denormalized, scalable way. You **must** utilize Convex's aggregate component capabilities to achieve $O(\log n)$ performance on read-paths instead of performing heavy, expensive table scans.

* **take this doc as reference for you to apply convex aggregation:**

https://www.convex.dev/components/aggregate

npm install @convex-dev/aggregate

* **Smooth Pagination:** Implement infinite scrolling/paginated loading so the global feed loads smoothly as users scroll down the page.

---

## 2. Social Graph — Follow System (Free Tier)

Every user must be able to follow and be followed by other users. This is a free-tier feature and is fundamental to what makes facy a social platform.

### Data Model
Add a `follows` table to the Convex schema:
```ts
follows: defineTable({
  followerId: v.id("users"),   // the user who pressed "Follow"
  followingId: v.id("users"),  // the user being followed
})
  .index("by_follower", ["followerId"])
  .index("by_following", ["followingId"])
  .index("by_follower_and_following", ["followerId", "followingId"])
```

Use Convex Aggregate (`followerCountAggregate`, `followingCountAggregate`) to maintain O(log n) follower/following counts — never table-scan `follows` for a count.

### Backend Functions
* `follows.toggle(followingId)` — mutation: if relationship exists delete it (unfollow), else insert it (follow). Returns `{ following: boolean }`.
* `follows.isFollowing(followingId)` — query: returns boolean for the viewer.
* `follows.counts(userId)` — query: returns `{ followers: number, following: number }` using the aggregate.
* `follows.listFollowers(userId)` — query: returns list of users who follow the given user (join with `users` table).
* `follows.listFollowing(userId)` — query: returns list of users the given user follows (join with `users` table).
* `follows.suggestions` — query: returns up to 6 users the viewer is **not** following. Start simple — exclude already-followed users and the viewer themselves, order by most recent. Later can be upgraded to mutual-follower ranking.

### UI

#### Follow Button
* Show a **Follow / Following** toggle button on every user's profile page and on suggestion cards.
* **Following** state: outlined button labeled "Following"; on hover changes to red "Unfollow".
* **Unfollowed** state: solid filled button labeled "Follow".
* The button must use `withOptimisticUpdate` so it responds instantly with no visible delay.

#### Profile Page
* Show **Followers** and **Following** counts as clickable links.
* Clicking opens a modal or navigates to `/profile/:id/followers` and `/profile/:id/following` listing the respective users.

#### Feed Tabs
* On the home feed (`/`), add two tabs at the top: **For You** (global feed, existing behavior) and **Following** (only posts from users the viewer follows).
* The Following tab uses a Convex query that filters posts by `authorId IN viewer's following list`.

#### "Who to Follow" Sidebar Widget
* In the right-side panel, below Trending, show a **"Who to follow"** card with 3–5 user suggestions (from `follows.suggestions`).
* Each row shows: avatar, display name, a short handle/bio snippet, and an inline **Follow** button.
* After following someone from the widget, remove them from the list and show the next suggestion.

#### Follow Notifications
* Extend the `notifications` table `type` union with `v.literal("new_follower")`.
* When a user follows someone, call `insertNotification` with type `"new_follower"` — the recipient is the person being followed.
* Display in the notifications panel as: _"Alice started following you."_

---

## 3. Real-Time Notification System (Free Tier)

Every user must receive **in-app notifications** when others interact with their content. This is a free-tier feature available to all users.

### Trigger Events
| Event | Notification sent to |
|---|---|
| Someone likes your post | Post author |
| Someone likes your comment | Comment author |
| Someone comments on your post | Post author |
| Someone replies to your comment | Original comment author |

### Data Model
Store notifications in a `notifications` Convex table:
```ts
notifications: defineTable({
  recipientId: v.id("users"),       // who receives it
  actorId: v.id("users"),           // who triggered it
  type: v.union(
    v.literal("like_post"),
    v.literal("like_comment"),
    v.literal("comment_on_post"),
    v.literal("reply_to_comment"),
  ),
  postId: v.optional(v.id("posts")),
  commentId: v.optional(v.id("comments")),
  read: v.boolean(),
})
  .index("by_recipient", ["recipientId", "read"])
```

### Rules
* **No self-notifications:** Never create a notification when a user interacts with their own content.
* **No duplicates:** If the same actor already has an unread notification of the same type on the same target, skip inserting a new one.
* **Real-time delivery:** Use a Convex reactive query (`useQuery(api.notifications.listForViewer)`) so the bell badge and notification list update instantly without polling.
* **Unread count badge:** Show a red badge on the notification bell icon in the sidebar with the count of unread notifications. The badge disappears once the user opens the panel and marks all as read.
* **Mark as read:** Provide a "Mark all as read" action and also mark individual notifications as read on click.

### UI
* A **bell icon** in the left sidebar (next to the other nav icons) shows the unread badge count.
* Clicking it opens a **notifications panel** (dropdown or slide-in drawer — your choice, but consistent with the app's UI language).
* Each notification row shows: actor avatar, a short human-readable description (e.g. "Alice liked your post"), and a relative timestamp.
* Clicking a notification navigates to the relevant post/comment and marks it as read.

### Backend Wiring
Notifications must be created inside the **same Convex mutation** that performs the action — not in a separate scheduled job — so they are atomic with the triggering write:
* `likes.toggle` → insert notification when liking (delete or skip when unliking)
* `comments.create` → insert notification for post author (comment) or comment author (reply)

---

## 4. Monetization & Subscription Management
* Integrate **Clerk Billing** to introduce a dual-tier business model: **Free Tier** vs. **Pro Tier**.
* The subscription status must be checked securely on the backend layer to guard premium routes and actions.

---

## 5. Premium AI Architecture (facy Agent)
Upgrading to the **Pro Tier** unlocks advanced AI-driven features powered by the **Vercel AI SDK** and **Vercel AI Gateway** (leveraging its high-performance streaming, caching, and fallback management). 

Implement the following two core AI layers:
1. **1-on-1 Direct Chat (Drawer):** Pro members access a persistent slide-in drawer (right-side overlay) to have a private, streaming conversation with the `facy` AI agent. The drawer is opened by clicking the ✨ Sparkles icon in the left sidebar — it slides over the page without navigating away. Free users clicking the icon are redirected to `/upgrade` instead. The drawer renders a full chat UI with message history, a typing indicator, and a streamed reply via `/api/chat`.
2. **Automated Thread Mentions (`@facy`) — Inline Suggestion Picker:**
   * Inside any comment thread, when a Pro user types `@facy` anywhere in the reply input, the system immediately detects the trigger (no submit required).
   * Upon detection, it reads the entire context of the post and the surrounding comment thread, then generates **3 short AI-suggested reply options** in real time.
   * These suggestions appear as selectable chips/cards **below the input field** — the user must pick one before submitting.
   * Selecting a suggestion replaces the input text with the chosen reply (removing the `@facy` trigger). The user can then edit further and submit normally as their own comment.
   * **Strict Access Control Rule:** Suggestions are only generated for verified **Pro Members**. If a Free Tier user types `@facy`, the mention is silently ignored — no suggestions appear and no AI reply is posted.

---

## 6. Strict Engineering Guidelines & Type Safety

> ### 🚨 CRITICAL RULE: The TypeScript Anti-Pattern Warning
> While implementing the mutations, handling incoming Svix webhooks, or processing Vercel AI streaming responses, you must strictly adhere to enterprise-grade type safety.
> 
> * **NO FORCED CASTING:** Do **NOT** use `as unknown as MyType` or force-cast dynamic objects using `any` just to silence the TypeScript compiler errors.
> * **Why?** Bypassing type checking creates massive runtime vulnerabilities. If an external API response payload or webhook metadata structure changes slightly, the app will crash silently in production.
> * **The Solution:** Always implement proper runtime type validation using tools like **Zod**, or rely explicitly on Convex's native database schema definitions to safely validate all parameters before processing them.

---

## 7. AI Code Review Gate (run before every push / production deploy)

Before merging to `main` or deploying, the codebase must pass an **AI-assisted code
review** focused on production safety, type integrity, and data protection. The
review checks the following, and any failure is a blocker:

### 7.1 Build & lint integrity
* `npx tsc --noEmit` must report **zero errors**.
* `npx eslint .` must report **zero errors** (warnings are triaged but do not block).
* No `any` casts or `eslint-disable` of `@typescript-eslint/no-explicit-any` used to
  silence inferred Convex/Clerk types — lean on the generated types instead.

### 7.2 Official type definitions only (no hand-rolled shapes)
* **Convex:** use the generated `Doc<"table">`, `Id<"table">`, `QueryCtx`/`MutationCtx`
  from `convex/_generated/*` and the `api`/`internal` references. Never re-type a
  document or hand-parse `paginationOpts`.
* **Clerk:** use `WebhookEvent` (`@clerk/backend`) for webhooks and the official
  `has({ feature })` / `auth()` helpers for entitlements. **Do not hand-parse session
  claims** (`o.sub`, `o.fms`, etc.) — that custom logic is forbidden and was removed.

### 7.3 Authorization — every function is protected
* Every public `mutation` that writes data calls `getCurrentUserOrThrow(ctx)` and
  verifies **ownership** before mutating (no IDOR: e.g. `markRead`, `remove` must
  confirm the row belongs to the caller).
* Queries that expose viewer-specific data resolve the viewer from
  `ctx.auth.getUserIdentity()` and never trust a client-supplied user id as the actor.

### 7.4 Payments & plan gating (one source of truth)
* Pro entitlement is checked **server-side** in two places and must agree:
  the chat route (`has({ feature: "facy_ai_chat" })`) and Convex
  (`isProUser(ctx)` reading `user.plan` set by the verified Svix billing webhook).
* The billing webhook plan slug (`"pro"`) must exactly match the Clerk dashboard
  plan slug, or DB-driven AI features silently fail.
* Client-side Pro checks (`ProGate`, `AppShell`) are **cosmetic only** and use the
  same `feature` key — they are never the security boundary.

### 7.5 No sensitive data over the wire
* Secrets (`VERCEL_AI_GATEWAY_TOKEN`, `OPENAI_API_KEY`, `CLERK_WEBHOOK_SIGNING_SECRET`)
  stay server-only; only `NEXT_PUBLIC_*` values may reach the client.
* No debug `console.log` of session claims / tokens / PII in server routes.
* User documents returned to **other** clients are projected through
  `toPublicUser()` — `email` is never sent to anyone but the profile owner. Any
  query returning an author/actor/profile must use this projection.