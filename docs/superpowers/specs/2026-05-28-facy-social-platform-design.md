# facy — Social Platform Design Spec
**Date:** 2026-05-28  
**Status:** Approved

---

## 1. Overview

facy is an AI-native Twitter/X-style social platform built on Next.js 16 (App Router), Convex, and Clerk. It has two user tiers — Free and Pro — with the Pro tier unlocking a streaming AI agent (`facy`) accessible via 1-on-1 chat and `@facy` thread mentions.

---

## 2. Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 16 App Router, Tailwind CSS v4 |
| Backend | Convex (queries / mutations / actions) |
| Auth | Clerk (JWT, webhooks already wired) |
| Billing | Clerk Billing (Free vs Pro plans) |
| Scalable counts | `@convex-dev/aggregate` — O(log n) reads |
| AI | Vercel AI SDK + OpenAI GPT-4o-mini |
| Image storage | Convex File Storage |

**Theme:** Dark (`#09090b` bg), purple (`#7c3aed`) + pink (`#db2777`) gradient accent.  
**Layout:** Twitter/X Classic — icon-only sidebar left, feed center, trending panel right.

---

## 3. Database Schema

### Tables

**`users`** *(existing)*
- `clerkId: string`, `email: string`, `firstName?: string`, `lastName?: string`, `imageUrl?: string`
- Index: `by_clerk_id`

**`posts`**
- `authorId: Id<"users">`, `text: string`, `imageId?: Id<"_storage">`
- Index: `by_creation_time` (for paginated feed)

**`comments`**
- `postId: Id<"posts">`, `authorId: Id<"users">`, `text: string`, `parentCommentId?: Id<"comments">`
- Indexes: `by_post_id`, `by_parent_comment_id`

**`likes`**
- `authorId: Id<"users">`, `targetId: Id<"posts"> | Id<"comments">` (validator: `v.union(v.id("posts"), v.id("comments"))`), `targetType: "post" | "comment"`
- Index: `by_author_and_target` (fields: `["authorId", "targetId"]`), `by_target` (field: `["targetId"]`)

**`bookmarks`**
- `userId: Id<"users">`, `postId: Id<"posts">`
- Index: `by_user_and_post` (uniqueness check), `by_user`

### Aggregate Components

Three aggregate instances from `@convex-dev/aggregate`:

| Name | Counts |
|---|---|
| `postLikesAggregate` | Likes per post |
| `commentLikesAggregate` | Likes per comment |
| `postCommentsAggregate` | Comments per post |

Each is updated atomically inside the same mutation that inserts/deletes its source row.

---

## 4. Layer 1 — Core Social Features

### Feed (`/`)
- `usePaginatedQuery(api.posts.list, {}, { initialNumItems: 20 })` — Convex pagination cursor
- Infinite scroll via scroll sentinel element
- Each `PostCard` shows: avatar, author name, text, optional image, like count, comment count, bookmark toggle

### Post Creation
1. Client calls `api.posts.generateUploadUrl` → gets Convex storage upload URL
2. Client POSTs image directly to storage URL
3. Client calls `api.posts.create` with `text` + optional `storageId`

### Likes
- Toggle mutation: checks `by_author_and_target` index → insert or delete like row
- Updates `postLikesAggregate` or `commentLikesAggregate` atomically in same transaction
- Optimistic UI via `useMutation` optimistic update

### Comments & Threads (`/post/[postId]`)
- Flat list with top-level + one level of nested replies (indented)
- `@facy` detected on submit → posts comment normally, then calls AI trigger mutation (Layer 3)

### Bookmarks (`/bookmarks`)
- Toggle mutation with `by_user_and_post` uniqueness check
- `/bookmarks` page lists all posts saved by the authenticated user

### Routes
| Path | Content |
|---|---|
| `/` | Feed |
| `/post/[postId]` | Thread view |
| `/bookmarks` | Saved posts |
| `/profile/[userId]` | User's posts |
| `/sign-in/[[...sign-in]]` | Clerk sign-in |
| `/sign-up/[[...sign-up]]` | Clerk sign-up |

---

## 5. Layer 2 — Clerk Billing

### Plans
- `free` — default on signup
- `pro` — paid plan via Clerk Billing portal

### Backend Gating
- Clerk embeds the active plan in the JWT via `publicMetadata.plan`
- Shared helper `isPro(identity: UserIdentity): boolean` reads `identity.publicMetadata?.plan === "pro"`
- All AI mutations/actions call `isPro` first — silent exit (no error) if Free
- Auth identity always derived via `ctx.auth.getUserIdentity()` — never passed as an argument

### Frontend
- `/upgrade` page with Free vs Pro feature comparison + Clerk billing portal component
- Pro badge in navbar next to username
- `@facy` composer hint shows "Pro feature" tooltip for Free users (non-blocking)

---

## 6. Layer 3 — facy AI Agent

### 1-on-1 Chat (`/chat`)
- Gated by `ProGate` component — redirects Free users to `/upgrade`
- Client: Vercel AI SDK `useChat` hook
- Server: `app/api/chat/route.ts` route handler
  - Verifies Clerk session + Pro plan server-side
  - Streams GPT-4o-mini response via Vercel AI SDK `streamText`
- Chat history is ephemeral (component state only, not persisted)

### `@facy` Thread Mentions
**Flow:**
1. User submits comment containing `@facy`
2. Comment is inserted normally via `api.comments.create`
3. `api.ai.triggerFacyReply` mutation is called:
   - Calls `isPro(identity)` — exits silently if Free
   - Schedules `internal.ai.generateReply` action via `ctx.scheduler.runAfter(0, ...)`
4. `internal.ai.generateReply` action (`"use node"`, separate file):
   - Reads post + full comment thread via `ctx.runQuery`
   - Calls GPT-4o-mini via Vercel AI SDK `generateText`
   - Validates response with Zod schema (no `as unknown as` casts)
   - Inserts reply as a new comment with `authorId` set to a seeded system user (a `users` row with `clerkId: "system_facy"` created by an `internalMutation` called once at deploy time), prefixed `✨`

**API key:** Stored in Convex environment variables (not `.env.local`) so it's accessible inside Convex actions.

---

## 7. Frontend Structure

### Components
| Component | Purpose |
|---|---|
| `AppShell` | 3-column layout wrapper |
| `PostCard` | Post with like/comment/bookmark actions |
| `CommentThread` | Recursive comment list with `@facy` detection |
| `PostComposer` | Text + image upload form |
| `ProGate` | Redirects Free users to `/upgrade` |
| `UserAvatar` | Clerk image with initials fallback |

### API Routes
| Route | Purpose |
|---|---|
| `app/api/chat/route.ts` | Vercel AI streaming endpoint for Pro chat |

### Sidebar Icons
Home · Explore · Notifications · Bookmarks · Profile · ✨ facy AI (Pro-badged) · Post button

---

## 8. Type Safety Rules

- **No `as unknown as MyType`** — Zod validates all external data (OpenAI responses, webhook payloads)
- Convex schema validators (`v.*`) used for all function arguments
- `Doc<"tableName">` and `Id<"tableName">` used throughout — no `string` for IDs
- `ctx` typed as `QueryCtx` / `MutationCtx` / `ActionCtx` — never `any`

---

## 9. Build Order

1. **Layer 1:** Schema → aggregates → posts CRUD → likes → comments → bookmarks → feed UI → thread UI → bookmarks UI
2. **Layer 2:** Clerk Billing plans → `isPro` helper → `/upgrade` page → Pro badge UI
3. **Layer 3:** Convex AI action → `triggerFacyReply` mutation → `/api/chat` route → `/chat` page
