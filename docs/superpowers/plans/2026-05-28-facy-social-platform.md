# facy Social Platform — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a full Twitter/X-style social platform with posts, likes, comments, bookmarks, Clerk Billing tiers, and a streaming GPT-4o-mini AI agent for Pro members.

**Architecture:** Three sequential layers — Layer 1 core social features (Convex backend + Next.js feed/thread/bookmarks UI), Layer 2 Clerk Billing with Free/Pro gating, Layer 3 AI agent (facy) for 1-on-1 chat and @facy thread mentions. Each layer is independently functional before the next begins.

**Tech Stack:** Next.js 16 App Router, Convex, @convex-dev/aggregate, Clerk + Clerk Billing, Vercel AI SDK, @ai-sdk/openai (GPT-4o-mini), Tailwind CSS v4, Zod, Lucide React, pnpm.

---

## File Map

### New Convex files
- `convex/convex.config.ts` — registers aggregate component instances
- `convex/aggregate.ts` — exports typed Aggregate instances
- `convex/lib/auth.ts` — `getCurrentUserOrThrow()` and `isPro()` helpers
- `convex/posts.ts` — post CRUD + paginated list + upload URL
- `convex/likes.ts` — toggle like mutation + count query
- `convex/comments.ts` — create comment + list by post
- `convex/bookmarks.ts` — toggle bookmark + list by user
- `convex/ai.ts` — `triggerFacyReply` mutation (schedules AI action)
- `convex/aiActions.ts` — `generateReply` internal action (`"use node"`)

### Modified Convex files
- `convex/schema.ts` — add posts, comments, likes, bookmarks tables
- `convex/users.ts` — add `getCurrentUser` public query

### New Next.js pages
- `app/page.tsx` — feed (replaces boilerplate)
- `app/post/[postId]/page.tsx` — thread view
- `app/bookmarks/page.tsx` — saved posts
- `app/profile/[userId]/page.tsx` — user's posts
- `app/upgrade/page.tsx` — Free→Pro upsell
- `app/chat/page.tsx` — Pro AI chat
- `app/sign-in/[[...sign-in]]/page.tsx` — Clerk sign-in
- `app/sign-up/[[...sign-up]]/page.tsx` — Clerk sign-up
- `app/api/chat/route.ts` — Vercel AI streaming endpoint

### Modified Next.js files
- `app/layout.tsx` — update title + metadata
- `app/globals.css` — dark purple/pink theme

### New components
- `components/AppShell.tsx` — 3-column layout + sidebar
- `components/PostCard.tsx` — post display with actions
- `components/PostComposer.tsx` — create post form
- `components/CommentThread.tsx` — comment list + reply form + @facy detection
- `components/UserAvatar.tsx` — Clerk avatar with fallback initials
- `components/ProGate.tsx` — redirect non-Pro users to /upgrade

---

## Layer 1 — Core Social Features

---

### Task 1: Install dependencies

**Files:** `package.json`, `pnpm-lock.yaml`

- [ ] **Step 1: Install runtime packages**

```bash
cd c:/dev/facy
pnpm add @convex-dev/aggregate zod ai @ai-sdk/openai lucide-react
```

Expected output: packages added, no peer-dep errors.

- [ ] **Step 2: Verify installs**

```bash
pnpm list @convex-dev/aggregate zod ai lucide-react
```

Expected: all four packages listed with version numbers.

- [ ] **Step 3: Commit**

```bash
git init
git add package.json pnpm-lock.yaml
git commit -m "chore: install aggregate, ai sdk, zod, lucide-react"
```

---

### Task 2: Convex component config + update schema

**Files:**
- Create: `convex/convex.config.ts`
- Modify: `convex/schema.ts`

- [ ] **Step 1: Create convex.config.ts**

```typescript
// convex/convex.config.ts
import { defineApp } from "convex/server";
import aggregate from "@convex-dev/aggregate/convex.config";

const app = defineApp();
app.use(aggregate, { name: "postLikes" });
app.use(aggregate, { name: "commentLikes" });
app.use(aggregate, { name: "postComments" });

export default app;
```

- [ ] **Step 2: Replace convex/schema.ts**

```typescript
// convex/schema.ts
import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  users: defineTable({
    clerkId: v.string(),
    email: v.string(),
    firstName: v.optional(v.string()),
    lastName: v.optional(v.string()),
    imageUrl: v.optional(v.string()),
  }).index("by_clerk_id", ["clerkId"]),

  posts: defineTable({
    authorId: v.id("users"),
    text: v.string(),
    imageId: v.optional(v.id("_storage")),
  }),

  comments: defineTable({
    postId: v.id("posts"),
    authorId: v.id("users"),
    text: v.string(),
    parentCommentId: v.optional(v.id("comments")),
  })
    .index("by_post_id", ["postId"])
    .index("by_parent_comment_id", ["parentCommentId"]),

  likes: defineTable({
    authorId: v.id("users"),
    targetId: v.union(v.id("posts"), v.id("comments")),
    targetType: v.union(v.literal("post"), v.literal("comment")),
  })
    .index("by_author_and_target", ["authorId", "targetId"])
    .index("by_target", ["targetId"]),

  bookmarks: defineTable({
    userId: v.id("users"),
    postId: v.id("posts"),
  })
    .index("by_user_and_post", ["userId", "postId"])
    .index("by_user", ["userId"]),
});
```

- [ ] **Step 3: Start dev server and confirm schema deploys without errors**

```bash
pnpm dev
```

Watch Convex output. Expected: `✔ Schema updated.` and no type errors. Stop server after confirming (`Ctrl+C`).

- [ ] **Step 4: Delete stale boilerplate**

Delete `convex/myFunctions.ts` — it references the removed `numbers` table and will cause type errors.

```bash
rm convex/myFunctions.ts
```

- [ ] **Step 5: Commit**

```bash
git add convex/convex.config.ts convex/schema.ts
git rm convex/myFunctions.ts
git commit -m "feat: add convex component config and full schema, remove boilerplate"
```

---

### Task 3: Aggregate instances

**Files:**
- Create: `convex/aggregate.ts`

- [ ] **Step 1: Create aggregate.ts**

```typescript
// convex/aggregate.ts
import { Aggregate } from "@convex-dev/aggregate";
import { components } from "./_generated/api";
import { Id } from "./_generated/dataModel";

// Tracks like count keyed by post ID
export const postLikesAggregate = new Aggregate<Id<"posts">>(
  components.postLikes,
);

// Tracks like count keyed by comment ID
export const commentLikesAggregate = new Aggregate<Id<"comments">>(
  components.commentLikes,
);

// Tracks comment count keyed by post ID
export const postCommentsAggregate = new Aggregate<Id<"posts">>(
  components.postComments,
);
```

- [ ] **Step 2: Start dev server and confirm no TypeScript errors in aggregate.ts**

```bash
pnpm dev
```

Expected: Convex compiles without errors. If `Aggregate` constructor signature differs from above, check `node_modules/@convex-dev/aggregate/dist/index.d.ts` for the correct overload and adjust accordingly. Stop server.

- [ ] **Step 3: Commit**

```bash
git add convex/aggregate.ts
git commit -m "feat: set up aggregate component instances for counts"
```

---

### Task 4: Auth helper

**Files:**
- Create: `convex/lib/auth.ts`
- Modify: `convex/users.ts`

- [ ] **Step 1: Create convex/lib/auth.ts**

```typescript
// convex/lib/auth.ts
import { MutationCtx, QueryCtx } from "../_generated/server";

export async function getCurrentUserOrThrow(ctx: QueryCtx | MutationCtx) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) throw new Error("Not authenticated");
  const user = await ctx.db
    .query("users")
    .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
    .unique();
  if (!user) throw new Error("User not found in database");
  return user;
}

export function isPro(identity: { publicMetadata?: Record<string, unknown> }): boolean {
  return identity.publicMetadata?.plan === "pro";
}
```

- [ ] **Step 2: Add getCurrentUser public query to convex/users.ts**

Append to the bottom of `convex/users.ts`:

```typescript
import { query } from "./_generated/server";
import { getCurrentUserOrThrow } from "./lib/auth";

export const getCurrentUser = query({
  args: {},
  handler: async (ctx) => {
    try {
      return await getCurrentUserOrThrow(ctx);
    } catch {
      return null;
    }
  },
});
```

- [ ] **Step 3: Confirm dev server compiles cleanly**

```bash
pnpm dev
```

Expected: no errors. Stop server.

- [ ] **Step 4: Commit**

```bash
git add convex/lib/auth.ts convex/users.ts
git commit -m "feat: add auth helpers getCurrentUserOrThrow and isPro"
```

---

### Task 5: Posts Convex functions

**Files:**
- Create: `convex/posts.ts`

- [ ] **Step 1: Create convex/posts.ts**

```typescript
// convex/posts.ts
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { paginationOptsValidator } from "convex/server";
import { getCurrentUserOrThrow } from "./lib/auth";
import { postLikesAggregate, postCommentsAggregate } from "./aggregate";

// Note: postLikesAggregate and postCommentsAggregate are read here (count queries)
// but are only written to in convex/likes.ts and convex/comments.ts respectively.

export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await getCurrentUserOrThrow(ctx);
    return await ctx.storage.generateUploadUrl();
  },
});

export const create = mutation({
  args: {
    text: v.string(),
    imageId: v.optional(v.id("_storage")),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrThrow(ctx);
    return await ctx.db.insert("posts", {
      authorId: user._id,
      text: args.text,
      imageId: args.imageId,
    });
  },
});

export const list = query({
  args: { paginationOpts: paginationOptsValidator },
  handler: async (ctx, args) => {
    const paginatedPosts = await ctx.db
      .query("posts")
      .order("desc")
      .paginate(args.paginationOpts);

    const postsWithMeta = await Promise.all(
      paginatedPosts.page.map(async (post) => {
        const author = await ctx.db.get(post.authorId);
        const imageUrl = post.imageId
          ? await ctx.storage.getUrl(post.imageId)
          : null;
        const likeCount = await postLikesAggregate.count(ctx, post._id);
        const commentCount = await postCommentsAggregate.count(ctx, post._id);

        // Check if current user liked this post
        let viewerLiked = false;
        const identity = await ctx.auth.getUserIdentity();
        if (identity) {
          const viewer = await ctx.db
            .query("users")
            .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
            .unique();
          if (viewer) {
            const existing = await ctx.db
              .query("likes")
              .withIndex("by_author_and_target", (q) =>
                q.eq("authorId", viewer._id).eq("targetId", post._id),
              )
              .unique();
            viewerLiked = existing !== null;
          }
        }

        return { ...post, author, imageUrl, likeCount, commentCount, viewerLiked };
      }),
    );

    return { ...paginatedPosts, page: postsWithMeta };
  },
});

export const getById = query({
  args: { postId: v.id("posts") },
  handler: async (ctx, args) => {
    const post = await ctx.db.get(args.postId);
    if (!post) return null;
    const author = await ctx.db.get(post.authorId);
    const imageUrl = post.imageId ? await ctx.storage.getUrl(post.imageId) : null;
    const likeCount = await postLikesAggregate.count(ctx, post._id);
    const commentCount = await postCommentsAggregate.count(ctx, post._id);

    let viewerLiked = false;
    const identity = await ctx.auth.getUserIdentity();
    if (identity) {
      const viewer = await ctx.db
        .query("users")
        .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
        .unique();
      if (viewer) {
        const existing = await ctx.db
          .query("likes")
          .withIndex("by_author_and_target", (q) =>
            q.eq("authorId", viewer._id).eq("targetId", post._id),
          )
          .unique();
        viewerLiked = existing !== null;
      }
    }

    return { ...post, author, imageUrl, likeCount, commentCount, viewerLiked };
  },
});

export const remove = mutation({
  args: { postId: v.id("posts") },
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrThrow(ctx);
    const post = await ctx.db.get(args.postId);
    if (!post) throw new Error("Post not found");
    if (post.authorId !== user._id) throw new Error("Not your post");
    await postLikesAggregate.delete(ctx, args.postId);
    await postCommentsAggregate.delete(ctx, args.postId);
    await ctx.db.delete(args.postId);
  },
});

export const getByUser = query({
  args: { userId: v.id("users"), paginationOpts: paginationOptsValidator },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("posts")
      .filter((q) => q.eq(q.field("authorId"), args.userId))
      .order("desc")
      .paginate(args.paginationOpts);
  },
});
```

- [ ] **Step 2: Start dev server and check for TypeScript errors**

```bash
pnpm dev
```

Expected: Convex compiles cleanly. If `postLikesAggregate.count(ctx, postId)` or `.insert`/`.delete` signatures don't match, open `node_modules/@convex-dev/aggregate/dist/index.d.ts` and use the correct method signatures. Stop server.

- [ ] **Step 3: Commit**

```bash
git add convex/posts.ts
git commit -m "feat: add posts Convex functions with aggregate counts"
```

---

### Task 6: Likes Convex functions

**Files:**
- Create: `convex/likes.ts`

- [ ] **Step 1: Create convex/likes.ts**

```typescript
// convex/likes.ts
import { v } from "convex/values";
import { mutation } from "./_generated/server";
import { getCurrentUserOrThrow } from "./lib/auth";
import { postLikesAggregate, commentLikesAggregate } from "./aggregate";

export const toggle = mutation({
  args: {
    targetId: v.union(v.id("posts"), v.id("comments")),
    targetType: v.union(v.literal("post"), v.literal("comment")),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrThrow(ctx);

    const existing = await ctx.db
      .query("likes")
      .withIndex("by_author_and_target", (q) =>
        q.eq("authorId", user._id).eq("targetId", args.targetId),
      )
      .unique();

    if (existing) {
      await ctx.db.delete(existing._id);
      if (args.targetType === "post") {
        await postLikesAggregate.delete(ctx, args.targetId as string);
      } else {
        await commentLikesAggregate.delete(ctx, args.targetId as string);
      }
      return { liked: false };
    } else {
      await ctx.db.insert("likes", {
        authorId: user._id,
        targetId: args.targetId,
        targetType: args.targetType,
      });
      if (args.targetType === "post") {
        await postLikesAggregate.insert(ctx, args.targetId as string);
      } else {
        await commentLikesAggregate.insert(ctx, args.targetId as string);
      }
      return { liked: true };
    }
  },
});
```

- [ ] **Step 2: Check compilation**

```bash
pnpm dev
```

Expected: no errors. Stop server.

- [ ] **Step 3: Commit**

```bash
git add convex/likes.ts
git commit -m "feat: add like toggle mutation with aggregate update"
```

---

### Task 7: Comments Convex functions

**Files:**
- Create: `convex/comments.ts`

- [ ] **Step 1: Create convex/comments.ts**

```typescript
// convex/comments.ts
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getCurrentUserOrThrow } from "./lib/auth";
import { postCommentsAggregate, commentLikesAggregate } from "./aggregate";

export const create = mutation({
  args: {
    postId: v.id("posts"),
    text: v.string(),
    parentCommentId: v.optional(v.id("comments")),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrThrow(ctx);
    const commentId = await ctx.db.insert("comments", {
      postId: args.postId,
      authorId: user._id,
      text: args.text,
      parentCommentId: args.parentCommentId,
    });
    await commentLikesAggregate.insert(ctx, commentId);
    await postCommentsAggregate.insert(ctx, args.postId);
    return commentId;
  },
});

export const listByPost = query({
  args: { postId: v.id("posts") },
  handler: async (ctx, args) => {
    const comments = await ctx.db
      .query("comments")
      .withIndex("by_post_id", (q) => q.eq("postId", args.postId))
      .order("asc")
      .take(200);

    const identity = await ctx.auth.getUserIdentity();
    let viewer = null;
    if (identity) {
      viewer = await ctx.db
        .query("users")
        .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
        .unique();
    }

    return Promise.all(
      comments.map(async (comment) => {
        const author = await ctx.db.get(comment.authorId);
        const likeCount = await commentLikesAggregate.count(ctx, comment._id);
        let viewerLiked = false;
        if (viewer) {
          const existing = await ctx.db
            .query("likes")
            .withIndex("by_author_and_target", (q) =>
              q.eq("authorId", viewer!._id).eq("targetId", comment._id),
            )
            .unique();
          viewerLiked = existing !== null;
        }
        return { ...comment, author, likeCount, viewerLiked };
      }),
    );
  },
});
```

- [ ] **Step 2: Check compilation**

```bash
pnpm dev
```

Expected: no errors. Stop server.

- [ ] **Step 3: Commit**

```bash
git add convex/comments.ts
git commit -m "feat: add comments Convex functions with aggregate counts"
```

---

### Task 8: Bookmarks Convex functions

**Files:**
- Create: `convex/bookmarks.ts`

- [ ] **Step 1: Create convex/bookmarks.ts**

```typescript
// convex/bookmarks.ts
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { paginationOptsValidator } from "convex/server";
import { getCurrentUserOrThrow } from "./lib/auth";

export const toggle = mutation({
  args: { postId: v.id("posts") },
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrThrow(ctx);

    const existing = await ctx.db
      .query("bookmarks")
      .withIndex("by_user_and_post", (q) =>
        q.eq("userId", user._id).eq("postId", args.postId),
      )
      .unique();

    if (existing) {
      await ctx.db.delete(existing._id);
      return { bookmarked: false };
    } else {
      await ctx.db.insert("bookmarks", {
        userId: user._id,
        postId: args.postId,
      });
      return { bookmarked: true };
    }
  },
});

export const isBookmarked = query({
  args: { postId: v.id("posts") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return false;
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!user) return false;
    const existing = await ctx.db
      .query("bookmarks")
      .withIndex("by_user_and_post", (q) =>
        q.eq("userId", user._id).eq("postId", args.postId),
      )
      .unique();
    return existing !== null;
  },
});

export const listByUser = query({
  args: { paginationOpts: paginationOptsValidator },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return { page: [], isDone: true, continueCursor: "" };
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!user) return { page: [], isDone: true, continueCursor: "" };

    const bookmarks = await ctx.db
      .query("bookmarks")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .order("desc")
      .paginate(args.paginationOpts);

    const postsWithMeta = await Promise.all(
      bookmarks.page.map(async (bookmark) => {
        const post = await ctx.db.get(bookmark.postId);
        if (!post) return null;
        const author = await ctx.db.get(post.authorId);
        const imageUrl = post.imageId
          ? await ctx.storage.getUrl(post.imageId)
          : null;
        return { ...post, author, imageUrl, bookmarkId: bookmark._id };
      }),
    );

    return {
      ...bookmarks,
      page: postsWithMeta.filter(Boolean),
    };
  },
});
```

- [ ] **Step 2: Check compilation**

```bash
pnpm dev
```

Expected: no errors. Stop server.

- [ ] **Step 3: Commit**

```bash
git add convex/bookmarks.ts
git commit -m "feat: add bookmarks toggle and list Convex functions"
```

---

### Task 9: App theme

**Files:**
- Modify: `app/globals.css`
- Modify: `app/layout.tsx`

- [ ] **Step 1: Replace app/globals.css**

```css
/* app/globals.css */
@import "tailwindcss";

:root {
  --bg: #09090b;
  --bg-card: #18181b;
  --bg-hover: #27272a;
  --border: #27272a;
  --text: #fafafa;
  --text-muted: #71717a;
  --accent-purple: #7c3aed;
  --accent-pink: #db2777;
}

* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

body {
  background-color: var(--bg);
  color: var(--text);
  font-family: var(--font-geist-sans), system-ui, sans-serif;
  min-height: 100vh;
}

.gradient-text {
  background: linear-gradient(135deg, #7c3aed, #db2777);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.gradient-bg {
  background: linear-gradient(135deg, #7c3aed, #db2777);
}

/* Scrollbar */
::-webkit-scrollbar { width: 4px; }
::-webkit-scrollbar-track { background: var(--bg); }
::-webkit-scrollbar-thumb { background: var(--border); border-radius: 2px; }
```

- [ ] **Step 2: Update app/layout.tsx metadata**

```typescript
// app/layout.tsx
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import ConvexClientProvider from "@/components/ConvexClientProvider";
import { ClerkProvider } from "@clerk/nextjs";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "facy — AI-native social",
  description: "The AI-native social platform",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <ClerkProvider dynamic>
          <ConvexClientProvider>{children}</ConvexClientProvider>
        </ClerkProvider>
      </body>
    </html>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add app/globals.css app/layout.tsx
git commit -m "feat: apply dark purple/pink theme"
```

---

### Task 10: UserAvatar + ProGate components

**Files:**
- Create: `components/UserAvatar.tsx`
- Create: `components/ProGate.tsx`

- [ ] **Step 1: Create components/UserAvatar.tsx**

```typescript
// components/UserAvatar.tsx
interface UserAvatarProps {
  imageUrl?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  size?: number;
}

export default function UserAvatar({
  imageUrl,
  firstName,
  lastName,
  size = 40,
}: UserAvatarProps) {
  const initials =
    [firstName?.[0], lastName?.[0]].filter(Boolean).join("").toUpperCase() ||
    "?";

  if (imageUrl) {
    return (
      <img
        src={imageUrl}
        alt={initials}
        width={size}
        height={size}
        style={{ width: size, height: size }}
        className="rounded-full object-cover flex-shrink-0"
      />
    );
  }

  return (
    <div
      style={{ width: size, height: size }}
      className="rounded-full gradient-bg flex items-center justify-center text-white font-bold flex-shrink-0 text-sm"
    >
      {initials}
    </div>
  );
}
```

- [ ] **Step 2: Create components/ProGate.tsx**

```typescript
// components/ProGate.tsx
"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useUser } from "@clerk/nextjs";

interface ProGateProps {
  children: React.ReactNode;
}

export default function ProGate({ children }: ProGateProps) {
  const { user, isLoaded } = useUser();
  const router = useRouter();

  const isPro =
    isLoaded &&
    user?.publicMetadata?.plan === "pro";

  useEffect(() => {
    if (isLoaded && !isPro) {
      router.replace("/upgrade");
    }
  }, [isLoaded, isPro, router]);

  if (!isLoaded) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-8 h-8 rounded-full gradient-bg animate-pulse" />
      </div>
    );
  }

  if (!isPro) return null;

  return <>{children}</>;
}
```

- [ ] **Step 3: Commit**

```bash
git add components/UserAvatar.tsx components/ProGate.tsx
git commit -m "feat: add UserAvatar and ProGate components"
```

---

### Task 11: AppShell + sidebar

**Files:**
- Create: `components/AppShell.tsx`

- [ ] **Step 1: Create components/AppShell.tsx**

```typescript
// components/AppShell.tsx
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  Search,
  Bell,
  Bookmark,
  User,
  Sparkles,
  PenSquare,
} from "lucide-react";
import { useUser, UserButton } from "@clerk/nextjs";

const navItems = [
  { href: "/", icon: Home, label: "Home" },
  { href: "/explore", icon: Search, label: "Explore" },
  { href: "/notifications", icon: Bell, label: "Notifications" },
  { href: "/bookmarks", icon: Bookmark, label: "Bookmarks" },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user } = useUser();
  const isPro = user?.publicMetadata?.plan === "pro";

  return (
    <div className="flex min-h-screen max-w-[1280px] mx-auto">
      {/* Left Sidebar */}
      <aside className="w-[72px] sticky top-0 h-screen flex flex-col items-center py-4 gap-2 border-r border-[var(--border)] flex-shrink-0">
        {/* Logo */}
        <Link href="/" className="mb-4">
          <div className="w-10 h-10 rounded-full gradient-bg flex items-center justify-center font-black text-white text-lg">
            f
          </div>
        </Link>

        {/* Nav icons */}
        {navItems.map(({ href, icon: Icon, label }) => (
          <Link
            key={href}
            href={href}
            title={label}
            className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors hover:bg-[var(--bg-hover)] ${
              pathname === href ? "text-white" : "text-[var(--text-muted)]"
            }`}
          >
            <Icon size={24} />
          </Link>
        ))}

        {/* Profile */}
        <Link
          href={user ? `/profile/${user.id}` : "/sign-in"}
          title="Profile"
          className="w-12 h-12 rounded-full flex items-center justify-center transition-colors hover:bg-[var(--bg-hover)] text-[var(--text-muted)]"
        >
          <User size={24} />
        </Link>

        {/* facy AI (Pro) */}
        <Link
          href={isPro ? "/chat" : "/upgrade"}
          title={isPro ? "facy AI" : "Upgrade to Pro"}
          className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors hover:bg-[var(--bg-hover)] ${
            isPro ? "text-purple-400" : "text-[var(--text-muted)]"
          }`}
        >
          <Sparkles size={24} />
        </Link>

        <div className="mt-auto flex flex-col items-center gap-3">
          {/* Post button */}
          <button
            onClick={() => document.getElementById("post-composer")?.focus()}
            className="w-12 h-12 rounded-full gradient-bg flex items-center justify-center text-white hover:opacity-90 transition-opacity"
            title="Post"
          >
            <PenSquare size={20} />
          </button>

          <UserButton afterSignOutUrl="/sign-in" />
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 border-r border-[var(--border)]">
        {children}
      </main>

      {/* Right Panel */}
      <aside className="w-[320px] hidden lg:block flex-shrink-0 p-4">
        <div className="bg-[var(--bg-card)] rounded-2xl p-4">
          <h2 className="font-bold text-lg mb-3">Trending</h2>
          <p className="text-[var(--text-muted)] text-sm">
            Trending topics will appear here.
          </p>
        </div>
      </aside>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add components/AppShell.tsx
git commit -m "feat: add AppShell with 3-column layout and icon sidebar"
```

---

### Task 12: PostComposer component

**Files:**
- Create: `components/PostComposer.tsx`

- [ ] **Step 1: Create components/PostComposer.tsx**

```typescript
// components/PostComposer.tsx
"use client";

import { useState, useRef } from "react";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useUser } from "@clerk/nextjs";
import { Image as ImageIcon, X } from "lucide-react";
import UserAvatar from "./UserAvatar";

export default function PostComposer() {
  const { user } = useUser();
  const [text, setText] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const createPost = useMutation(api.posts.create);
  const generateUploadUrl = useMutation(api.posts.generateUploadUrl);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleSubmit = async () => {
    if (!text.trim() && !imageFile) return;
    setIsSubmitting(true);
    try {
      let imageId: string | undefined;
      if (imageFile) {
        const uploadUrl = await generateUploadUrl();
        const res = await fetch(uploadUrl, {
          method: "POST",
          headers: { "Content-Type": imageFile.type },
          body: imageFile,
        });
        const { storageId } = await res.json() as { storageId: string };
        imageId = storageId;
      }
      await createPost({ text: text.trim(), imageId: imageId as never });
      setText("");
      setImageFile(null);
      setImagePreview(null);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!user) return null;

  return (
    <div className="p-4 border-b border-[var(--border)] flex gap-3">
      <UserAvatar
        imageUrl={user.imageUrl}
        firstName={user.firstName}
        lastName={user.lastName}
        size={40}
      />
      <div className="flex-1">
        <textarea
          id="post-composer"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="What's happening?"
          className="w-full bg-transparent text-white placeholder-[var(--text-muted)] resize-none outline-none text-lg min-h-[80px]"
          maxLength={280}
        />
        {imagePreview && (
          <div className="relative mt-2 inline-block">
            <img
              src={imagePreview}
              alt="preview"
              className="max-h-64 rounded-2xl object-cover"
            />
            <button
              onClick={() => { setImageFile(null); setImagePreview(null); }}
              className="absolute top-2 right-2 bg-black/60 rounded-full p-1 text-white hover:bg-black/80"
            >
              <X size={16} />
            </button>
          </div>
        )}
        <div className="flex items-center justify-between mt-3 border-t border-[var(--border)] pt-3">
          <button
            onClick={() => fileInputRef.current?.click()}
            className="text-purple-400 hover:bg-purple-400/10 p-2 rounded-full transition-colors"
          >
            <ImageIcon size={20} />
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleImageChange}
          />
          <div className="flex items-center gap-3">
            {text.length > 0 && (
              <span className={`text-sm ${text.length > 260 ? "text-red-400" : "text-[var(--text-muted)]"}`}>
                {280 - text.length}
              </span>
            )}
            <button
              onClick={handleSubmit}
              disabled={(!text.trim() && !imageFile) || isSubmitting}
              className="gradient-bg text-white px-5 py-2 rounded-full font-bold text-sm disabled:opacity-50 hover:opacity-90 transition-opacity"
            >
              {isSubmitting ? "Posting…" : "Post"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add components/PostComposer.tsx
git commit -m "feat: add PostComposer with text and image upload"
```

---

### Task 13: PostCard component

**Files:**
- Create: `components/PostCard.tsx`

- [ ] **Step 1: Create components/PostCard.tsx**

```typescript
// components/PostCard.tsx
"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Heart, MessageCircle, Bookmark } from "lucide-react";
import UserAvatar from "./UserAvatar";
import { Id } from "@/convex/_generated/dataModel";

interface PostCardProps {
  post: {
    _id: Id<"posts">;
    text: string;
    imageUrl?: string | null;
    likeCount: number;
    commentCount: number;
    viewerLiked: boolean;
    author: {
      firstName?: string | null;
      lastName?: string | null;
      imageUrl?: string | null;
      clerkId: string;
    } | null;
    _creationTime: number;
  };
  viewerBookmarked?: boolean;
}

export default function PostCard({ post, viewerBookmarked = false }: PostCardProps) {
  const [liked, setLiked] = useState(post.viewerLiked);
  const [likeCount, setLikeCount] = useState(post.likeCount);
  const [bookmarked, setBookmarked] = useState(viewerBookmarked);

  const toggleLike = useMutation(api.likes.toggle);
  const toggleBookmark = useMutation(api.bookmarks.toggle);

  const authorName =
    [post.author?.firstName, post.author?.lastName].filter(Boolean).join(" ") ||
    "Anonymous";

  const timeAgo = (ts: number) => {
    const diff = Date.now() - ts;
    if (diff < 60_000) return `${Math.floor(diff / 1000)}s`;
    if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m`;
    if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)}h`;
    return `${Math.floor(diff / 86_400_000)}d`;
  };

  const handleLike = async () => {
    setLiked((v) => !v);
    setLikeCount((v) => (liked ? v - 1 : v + 1));
    await toggleLike({ targetId: post._id, targetType: "post" });
  };

  const handleBookmark = async () => {
    setBookmarked((v) => !v);
    await toggleBookmark({ postId: post._id });
  };

  return (
    <article className="p-4 border-b border-[var(--border)] hover:bg-[var(--bg-hover)]/30 transition-colors flex gap-3">
      <UserAvatar
        imageUrl={post.author?.imageUrl}
        firstName={post.author?.firstName}
        lastName={post.author?.lastName}
        size={40}
      />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <Link
            href={`/profile/${post.author?.clerkId ?? ""}`}
            className="font-bold hover:underline truncate"
          >
            {authorName}
          </Link>
          <span className="text-[var(--text-muted)] text-sm">
            · {timeAgo(post._creationTime)}
          </span>
        </div>
        <Link href={`/post/${post._id}`}>
          <p className="mt-1 text-[15px] leading-relaxed whitespace-pre-wrap break-words">
            {post.text}
          </p>
          {post.imageUrl && (
            <img
              src={post.imageUrl}
              alt="post image"
              className="mt-3 rounded-2xl max-h-96 w-full object-cover"
            />
          )}
        </Link>
        <div className="flex items-center gap-6 mt-3 text-[var(--text-muted)]">
          <Link
            href={`/post/${post._id}`}
            className="flex items-center gap-1.5 hover:text-purple-400 transition-colors text-sm"
          >
            <MessageCircle size={18} />
            <span>{post.commentCount}</span>
          </Link>
          <button
            onClick={handleLike}
            className={`flex items-center gap-1.5 transition-colors text-sm hover:text-pink-500 ${
              liked ? "text-pink-500" : ""
            }`}
          >
            <Heart size={18} fill={liked ? "currentColor" : "none"} />
            <span>{likeCount}</span>
          </button>
          <button
            onClick={handleBookmark}
            className={`flex items-center gap-1.5 transition-colors text-sm hover:text-purple-400 ${
              bookmarked ? "text-purple-400" : ""
            }`}
          >
            <Bookmark size={18} fill={bookmarked ? "currentColor" : "none"} />
          </button>
        </div>
      </div>
    </article>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add components/PostCard.tsx
git commit -m "feat: add PostCard with like and bookmark actions"
```

---

### Task 14: Feed page

**Files:**
- Modify: `app/page.tsx`

- [ ] **Step 1: Replace app/page.tsx**

```typescript
// app/page.tsx
"use client";

import { usePaginatedQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useEffect, useRef } from "react";
import { Authenticated, Unauthenticated } from "convex/react";
import { SignInButton, SignUpButton } from "@clerk/nextjs";
import AppShell from "@/components/AppShell";
import PostCard from "@/components/PostCard";
import PostComposer from "@/components/PostComposer";

function Feed() {
  const { results, status, loadMore } = usePaginatedQuery(
    api.posts.list,
    {},
    { initialNumItems: 20 },
  );
  const sentinelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && status === "CanLoadMore") {
          loadMore(20);
        }
      },
      { threshold: 0.1 },
    );
    const sentinel = sentinelRef.current;
    if (sentinel) observer.observe(sentinel);
    return () => observer.disconnect();
  }, [status, loadMore]);

  return (
    <AppShell>
      <div className="border-b border-[var(--border)] px-4 py-3">
        <h1 className="font-bold text-xl">Home</h1>
      </div>
      <Authenticated>
        <PostComposer />
      </Authenticated>
      <div>
        {results.map((post) => (
          <PostCard key={post._id} post={post} />
        ))}
        {status === "LoadingMore" && (
          <div className="p-8 flex justify-center">
            <div className="w-6 h-6 rounded-full border-2 border-purple-400 border-t-transparent animate-spin" />
          </div>
        )}
        <div ref={sentinelRef} className="h-4" />
      </div>
    </AppShell>
  );
}

function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-8 p-8">
      <div>
        <h1 className="text-6xl font-black gradient-text mb-2">facy</h1>
        <p className="text-[var(--text-muted)] text-center text-lg">
          AI-native social platform
        </p>
      </div>
      <div className="flex gap-4">
        <SignInButton mode="modal">
          <button className="px-6 py-3 border border-[var(--border)] rounded-full font-bold hover:bg-[var(--bg-hover)] transition-colors">
            Sign in
          </button>
        </SignInButton>
        <SignUpButton mode="modal">
          <button className="gradient-bg px-6 py-3 rounded-full font-bold text-white hover:opacity-90 transition-opacity">
            Get started
          </button>
        </SignUpButton>
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <>
      <Authenticated>
        <Feed />
      </Authenticated>
      <Unauthenticated>
        <LandingPage />
      </Unauthenticated>
    </>
  );
}
```

- [ ] **Step 2: Start dev server and open http://localhost:3000**

```bash
pnpm dev
```

Expected: landing page with sign-in/sign-up buttons shown for unauthenticated users. Sign in → feed with PostComposer at top. Create a post → it appears immediately. Scroll to bottom → more posts load (if any).

- [ ] **Step 3: Commit**

```bash
git add app/page.tsx
git commit -m "feat: add feed page with infinite scroll and PostComposer"
```

---

### Task 15: Sign-in / Sign-up pages

**Files:**
- Create: `app/sign-in/[[...sign-in]]/page.tsx`
- Create: `app/sign-up/[[...sign-up]]/page.tsx`

- [ ] **Step 1: Create sign-in page**

```typescript
// app/sign-in/[[...sign-in]]/page.tsx
import { SignIn } from "@clerk/nextjs";

export default function SignInPage() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <SignIn />
    </div>
  );
}
```

- [ ] **Step 2: Create sign-up page**

```typescript
// app/sign-up/[[...sign-up]]/page.tsx
import { SignUp } from "@clerk/nextjs";

export default function SignUpPage() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <SignUp />
    </div>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add app/sign-in app/sign-up
git commit -m "feat: add Clerk sign-in and sign-up pages"
```

---

### Task 16: CommentThread component

**Files:**
- Create: `components/CommentThread.tsx`

- [ ] **Step 1: Create components/CommentThread.tsx**

```typescript
// components/CommentThread.tsx
"use client";

import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Heart } from "lucide-react";
import { useUser } from "@clerk/nextjs";
import UserAvatar from "./UserAvatar";
import { Id } from "@/convex/_generated/dataModel";

interface Comment {
  _id: Id<"comments">;
  text: string;
  postId: Id<"posts">;
  parentCommentId?: Id<"comments">;
  likeCount: number;
  viewerLiked: boolean;
  author: {
    firstName?: string | null;
    lastName?: string | null;
    imageUrl?: string | null;
  } | null;
  _creationTime: number;
}

interface CommentThreadProps {
  postId: Id<"posts">;
  comments: Comment[];
}

function CommentItem({
  comment,
  replies,
  postId,
  allComments,
}: {
  comment: Comment;
  replies: Comment[];
  postId: Id<"posts">;
  allComments: Comment[];
}) {
  const [liked, setLiked] = useState(comment.viewerLiked);
  const [likeCount, setLikeCount] = useState(comment.likeCount);
  const [replyText, setReplyText] = useState("");
  const [showReply, setShowReply] = useState(false);

  const toggleLike = useMutation(api.likes.toggle);
  const createComment = useMutation(api.comments.create);
  const triggerFacyReply = useMutation(api.ai.triggerFacyReply);

  const authorName =
    [comment.author?.firstName, comment.author?.lastName]
      .filter(Boolean)
      .join(" ") || "Anonymous";

  const handleLike = async () => {
    setLiked((v) => !v);
    setLikeCount((v) => (liked ? v - 1 : v + 1));
    await toggleLike({ targetId: comment._id, targetType: "comment" });
  };

  const handleReply = async () => {
    if (!replyText.trim()) return;
    await createComment({
      postId,
      text: replyText.trim(),
      parentCommentId: comment._id,
    });
    if (replyText.includes("@facy")) {
      await triggerFacyReply({ postId });
    }
    setReplyText("");
    setShowReply(false);
  };

  return (
    <div className="flex gap-3 py-3">
      <UserAvatar
        imageUrl={comment.author?.imageUrl}
        firstName={comment.author?.firstName}
        lastName={comment.author?.lastName}
        size={36}
      />
      <div className="flex-1 min-w-0">
        <span className="font-bold text-sm">{authorName}</span>
        <p className="text-[15px] leading-relaxed mt-0.5 whitespace-pre-wrap break-words">
          {comment.text}
        </p>
        <div className="flex items-center gap-4 mt-2 text-[var(--text-muted)]">
          <button
            onClick={() => setShowReply((v) => !v)}
            className="text-xs hover:text-purple-400 transition-colors"
          >
            Reply
          </button>
          <button
            onClick={handleLike}
            className={`flex items-center gap-1 text-xs hover:text-pink-500 transition-colors ${liked ? "text-pink-500" : ""}`}
          >
            <Heart size={14} fill={liked ? "currentColor" : "none"} />
            {likeCount > 0 && <span>{likeCount}</span>}
          </button>
        </div>

        {showReply && (
          <div className="mt-2 flex gap-2">
            <input
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder="Reply… (type @facy for AI)"
              className="flex-1 bg-[var(--bg-card)] border border-[var(--border)] rounded-full px-4 py-1.5 text-sm outline-none focus:border-purple-500"
              onKeyDown={(e) => e.key === "Enter" && void handleReply()}
            />
            <button
              onClick={() => void handleReply()}
              disabled={!replyText.trim()}
              className="gradient-bg text-white px-3 py-1.5 rounded-full text-sm font-bold disabled:opacity-50"
            >
              Reply
            </button>
          </div>
        )}

        {/* Nested replies */}
        {replies.length > 0 && (
          <div className="mt-2 ml-4 border-l border-[var(--border)] pl-4 space-y-2">
            {replies.map((reply) => (
              <CommentItem
                key={reply._id}
                comment={reply}
                replies={allComments.filter((c) => c.parentCommentId === reply._id)}
                postId={postId}
                allComments={allComments}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function CommentThread({ postId, comments }: CommentThreadProps) {
  const { isSignedIn } = useUser();
  const [text, setText] = useState("");
  const createComment = useMutation(api.comments.create);
  const triggerFacyReply = useMutation(api.ai.triggerFacyReply);

  const topLevel = comments.filter((c) => !c.parentCommentId);

  const handleSubmit = async () => {
    if (!text.trim()) return;
    await createComment({ postId, text: text.trim() });
    if (text.includes("@facy")) {
      await triggerFacyReply({ postId });
    }
    setText("");
  };

  return (
    <div>
      {isSignedIn && (
        <div className="p-4 border-b border-[var(--border)] flex gap-3">
          <div className="flex-1">
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Post your reply… (type @facy for AI)"
              className="w-full bg-transparent outline-none text-[15px] placeholder-[var(--text-muted)]"
              onKeyDown={(e) => e.key === "Enter" && void handleSubmit()}
            />
            <div className="flex justify-end mt-2">
              <button
                onClick={() => void handleSubmit()}
                disabled={!text.trim()}
                className="gradient-bg text-white px-4 py-1.5 rounded-full text-sm font-bold disabled:opacity-50"
              >
                Reply
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="divide-y divide-[var(--border)]">
        {topLevel.map((comment) => (
          <div key={comment._id} className="px-4">
            <CommentItem
              comment={comment}
              replies={comments.filter((c) => c.parentCommentId === comment._id)}
              postId={postId}
              allComments={comments}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add components/CommentThread.tsx
git commit -m "feat: add CommentThread with nested replies and @facy detection"
```

---

### Task 17: Thread page

**Files:**
- Create: `app/post/[postId]/page.tsx`

- [ ] **Step 1: Create app/post/[postId]/page.tsx**

```typescript
// app/post/[postId]/page.tsx
"use client";

import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useParams } from "next/navigation";
import AppShell from "@/components/AppShell";
import PostCard from "@/components/PostCard";
import CommentThread from "@/components/CommentThread";
import { Id } from "@/convex/_generated/dataModel";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function ThreadPage() {
  const params = useParams();
  const postId = params.postId as Id<"posts">;

  const post = useQuery(api.posts.getById, { postId });
  const comments = useQuery(api.comments.listByPost, { postId });

  return (
    <AppShell>
      <div className="border-b border-[var(--border)] px-4 py-3 flex items-center gap-4">
        <Link
          href="/"
          className="text-[var(--text-muted)] hover:text-white transition-colors"
        >
          <ArrowLeft size={20} />
        </Link>
        <h1 className="font-bold text-xl">Post</h1>
      </div>

      {post === undefined ? (
        <div className="p-8 flex justify-center">
          <div className="w-6 h-6 rounded-full border-2 border-purple-400 border-t-transparent animate-spin" />
        </div>
      ) : post === null ? (
        <div className="p-8 text-[var(--text-muted)] text-center">Post not found.</div>
      ) : (
        <>
          <PostCard post={post} />
          <CommentThread postId={postId} comments={comments ?? []} />
        </>
      )}
    </AppShell>
  );
}
```

- [ ] **Step 2: Verify thread page works**

```bash
pnpm dev
```

Create a post from the feed, click on it — thread page should load with the post and an empty comment box. Add a comment — it appears immediately. Stop server.

- [ ] **Step 3: Commit**

```bash
git add app/post
git commit -m "feat: add thread page with post and comments"
```

---

### Task 18: Bookmarks + Profile pages

**Files:**
- Create: `app/bookmarks/page.tsx`
- Create: `app/profile/[userId]/page.tsx`

- [ ] **Step 1: Create app/bookmarks/page.tsx**

```typescript
// app/bookmarks/page.tsx
"use client";

import { usePaginatedQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import AppShell from "@/components/AppShell";
import PostCard from "@/components/PostCard";
import { RedirectToSignIn, useUser } from "@clerk/nextjs";

export default function BookmarksPage() {
  const { isSignedIn, isLoaded } = useUser();
  const { results, status, loadMore } = usePaginatedQuery(
    api.bookmarks.listByUser,
    {},
    { initialNumItems: 20 },
  );

  if (isLoaded && !isSignedIn) return <RedirectToSignIn />;

  return (
    <AppShell>
      <div className="border-b border-[var(--border)] px-4 py-3">
        <h1 className="font-bold text-xl">Bookmarks</h1>
      </div>
      {results.length === 0 && status === "Exhausted" ? (
        <div className="p-8 text-[var(--text-muted)] text-center">
          No bookmarks yet. Tap the bookmark icon on any post to save it.
        </div>
      ) : (
        <>
          {results.map((post) =>
            post ? <PostCard key={post._id} post={post} viewerBookmarked /> : null,
          )}
          {status === "CanLoadMore" && (
            <button
              onClick={() => loadMore(20)}
              className="w-full p-4 text-purple-400 text-sm hover:bg-[var(--bg-hover)] transition-colors"
            >
              Load more
            </button>
          )}
        </>
      )}
    </AppShell>
  );
}
```

- [ ] **Step 2: Create app/profile/[userId]/page.tsx**

```typescript
// app/profile/[userId]/page.tsx
// Note: [userId] in the URL is the Clerk user ID (e.g. "user_abc123"), NOT the Convex _id.
// AppShell links to /profile/${user.id} where user.id is the Clerk ID.
"use client";

import { usePaginatedQuery, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useParams } from "next/navigation";
import AppShell from "@/components/AppShell";
import PostCard from "@/components/PostCard";
import UserAvatar from "@/components/UserAvatar";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export default function ProfilePage() {
  const params = useParams();
  const clerkId = params.userId as string; // This is the Clerk user ID from the URL

  const user = useQuery(api.users.getByClerkId, { clerkId });
  const { results, status, loadMore } = usePaginatedQuery(
    api.posts.getByUser,
    user ? { userId: user._id } : "skip",
    { initialNumItems: 20 },
  );

  return (
    <AppShell>
      <div className="border-b border-[var(--border)] px-4 py-3 flex items-center gap-4">
        <Link href="/" className="text-[var(--text-muted)] hover:text-white">
          <ArrowLeft size={20} />
        </Link>
        <h1 className="font-bold text-xl">Profile</h1>
      </div>

      {user && (
        <div className="p-4 border-b border-[var(--border)] flex items-center gap-4">
          <UserAvatar
            imageUrl={user.imageUrl}
            firstName={user.firstName}
            lastName={user.lastName}
            size={64}
          />
          <div>
            <p className="font-bold text-lg">
              {[user.firstName, user.lastName].filter(Boolean).join(" ") ||
                "Anonymous"}
            </p>
            <p className="text-[var(--text-muted)] text-sm">{user.email}</p>
          </div>
        </div>
      )}

      {results.map((post) => (
        // getByUser returns basic post docs; counts shown as 0 on profile (full counts load on thread page)
        <PostCard
          key={post._id}
          post={{
            ...post,
            likeCount: 0,
            commentCount: 0,
            viewerLiked: false,
            author: user ?? null,
            imageUrl: null,
          }}
        />
      ))}
      {status === "CanLoadMore" && (
        <button
          onClick={() => loadMore(20)}
          className="w-full p-4 text-purple-400 text-sm hover:bg-[var(--bg-hover)] transition-colors"
        >
          Load more
        </button>
      )}
    </AppShell>
  );
}
```

- [ ] **Step 3: Add `getById` query to convex/users.ts** (append):

```typescript
export const getById = query({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.userId);
  },
});

export const getByClerkId = query({
  args: { clerkId: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", args.clerkId))
      .unique();
  },
});
```

- [ ] **Step 4: Commit**

```bash
git add app/bookmarks app/profile convex/users.ts
git commit -m "feat: add bookmarks and profile pages"
```

---

## Layer 2 — Clerk Billing

---

### Task 19: Upgrade page + Pro badge

**Files:**
- Create: `app/upgrade/page.tsx`

- [ ] **Step 1: Create app/upgrade/page.tsx**

```typescript
// app/upgrade/page.tsx
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Check, Sparkles } from "lucide-react";

export default async function UpgradePage() {
  const { sessionClaims } = await auth();
  if (sessionClaims?.metadata?.plan === "pro") redirect("/chat");

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-8 gap-12">
      <div className="text-center">
        <h1 className="text-4xl font-black mb-2">
          Upgrade to{" "}
          <span className="gradient-text">facy Pro</span>
        </h1>
        <p className="text-[var(--text-muted)] text-lg">
          Unlock the AI-powered social experience
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-2xl">
        {/* Free tier */}
        <div className="border border-[var(--border)] rounded-2xl p-6 bg-[var(--bg-card)]">
          <h2 className="font-bold text-xl mb-1">Free</h2>
          <p className="text-3xl font-black mb-4">$0</p>
          <ul className="space-y-2 text-sm text-[var(--text-muted)]">
            {["Post text & images", "Like & comment", "Bookmarks", "Infinite feed"].map((f) => (
              <li key={f} className="flex items-center gap-2">
                <Check size={16} className="text-purple-400" /> {f}
              </li>
            ))}
          </ul>
        </div>

        {/* Pro tier */}
        <div className="border border-purple-500 rounded-2xl p-6 bg-[var(--bg-card)] relative overflow-hidden">
          <div className="absolute top-0 right-0 gradient-bg text-white text-xs font-bold px-3 py-1 rounded-bl-xl">
            PRO
          </div>
          <h2 className="font-bold text-xl mb-1 gradient-text">Pro</h2>
          <p className="text-3xl font-black mb-4">$9<span className="text-base font-normal text-[var(--text-muted)]">/mo</span></p>
          <ul className="space-y-2 text-sm mb-6">
            {[
              "Everything in Free",
              "1-on-1 facy AI chat",
              "@facy mentions in threads",
              "Powered by GPT-4o-mini",
            ].map((f) => (
              <li key={f} className="flex items-center gap-2">
                <Sparkles size={16} className="text-purple-400" /> {f}
              </li>
            ))}
          </ul>
          {/* Clerk Billing upgrade button */}
          {/* Replace href with your Clerk Billing checkout URL from the Clerk Dashboard */}
          <a
            href="https://billing.clerk.com/checkout"
            className="gradient-bg text-white w-full py-3 rounded-full font-bold text-sm text-center block hover:opacity-90 transition-opacity"
          >
            Upgrade to Pro
          </a>
        </div>
      </div>

      <Link href="/" className="text-[var(--text-muted)] text-sm hover:text-white">
        ← Back to feed
      </Link>
    </div>
  );
}
```

**Note:** Replace `https://billing.clerk.com/checkout` with the actual Clerk Billing checkout URL for your Pro plan from the Clerk Dashboard → Billing section. Clerk Billing requires plan setup in the dashboard before the checkout link works.

- [ ] **Step 2: Commit**

```bash
git add app/upgrade
git commit -m "feat: add upgrade page with Free/Pro comparison"
```

---

## Layer 3 — facy AI Agent

---

### Task 20: Seed system facy user + AI Convex functions

**Files:**
- Create: `convex/ai.ts`
- Create: `convex/aiActions.ts`

- [ ] **Step 1: Create convex/ai.ts**

```typescript
// convex/ai.ts
import { v } from "convex/values";
import { internalMutation, mutation } from "./_generated/server";
import { internal } from "./_generated/api";
import { getCurrentUserOrThrow, isPro } from "./lib/auth";

// Call this once from the Convex dashboard to seed the system user
export const seedFacyUser = internalMutation({
  args: {},
  handler: async (ctx) => {
    const existing = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", "system_facy"))
      .unique();
    if (existing) return existing._id;
    return await ctx.db.insert("users", {
      clerkId: "system_facy",
      email: "facy@system.internal",
      firstName: "facy",
      lastName: "AI",
    });
  },
});

export const triggerFacyReply = mutation({
  args: { postId: v.id("posts") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return;
    if (!isPro(identity)) return; // Silent exit for free tier

    await ctx.scheduler.runAfter(0, internal.aiActions.generateReply, {
      postId: args.postId,
    });
  },
});
```

- [ ] **Step 2: Create convex/aiActions.ts**

```typescript
// convex/aiActions.ts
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
      console.error("OPENAI_API_KEY not set in Convex environment");
      return;
    }

    // Get post and comments for context
    const post = await ctx.runQuery(internal.aiActions.getPostContext, {
      postId: args.postId,
    });
    if (!post) return;

    const openai = createOpenAI({ apiKey: openaiApiKey });

    const prompt = `You are facy, a helpful and witty AI assistant on a social platform.
    
Post: "${post.text}"

Thread context:
${post.comments.map((c: { authorName: string; text: string }) => `- ${c.authorName}: ${c.text}`).join("\n")}

Respond with a helpful, relevant, and concise reply (max 280 characters). Be conversational and engaging.`;

    const { text: rawText } = await generateText({
      model: openai("gpt-4o-mini"),
      prompt,
      maxTokens: 150,
    });

    const parsed = replySchema.safeParse({ text: rawText.trim() });
    if (!parsed.success) {
      console.error("AI response validation failed:", parsed.error);
      return;
    }

    await ctx.runMutation(internal.aiActions.insertFacyComment, {
      postId: args.postId,
      text: `✨ ${parsed.data.text}`,
    });
  },
});

export const getPostContext = internalAction({
  args: { postId: v.id("posts") },
  handler: async (ctx, args): Promise<{ text: string; comments: Array<{ authorName: string; text: string }> } | null> => {
    const post = await ctx.runQuery(internal.aiActions.fetchPostForContext, {
      postId: args.postId,
    });
    return post;
  },
});

export const insertFacyComment = internalAction({
  args: { postId: v.id("posts"), text: v.string() },
  handler: async (ctx, args) => {
    await ctx.runMutation(internal.aiActions.writeFacyComment, {
      postId: args.postId,
      text: args.text,
    });
  },
});
```

Wait — actions cannot call `ctx.db`. We need internal queries and mutations for the DB operations. Let me restructure. Replace `convex/aiActions.ts` with:

```typescript
// convex/aiActions.ts
"use node";

import { v } from "convex/values";
import { internalAction, internalMutation, internalQuery } from "./_generated/server";
import { internal } from "./_generated/api";
import { createOpenAI } from "@ai-sdk/openai";
import { generateText } from "ai";
import { z } from "zod";

const replySchema = z.object({
  text: z.string().min(1).max(500),
});

// Fetches post + comments for AI context
export const fetchPostForContext = internalQuery({
  args: { postId: v.id("posts") },
  handler: async (ctx, args) => {
    const post = await ctx.db.get(args.postId);
    if (!post) return null;

    const comments = await ctx.db
      .query("comments")
      .withIndex("by_post_id", (q) => q.eq("postId", args.postId))
      .order("asc")
      .take(50);

    const commentsWithAuthors = await Promise.all(
      comments.map(async (c) => {
        const author = await ctx.db.get(c.authorId);
        const authorName =
          [author?.firstName, author?.lastName].filter(Boolean).join(" ") ||
          "Someone";
        return { authorName, text: c.text };
      }),
    );

    return { text: post.text, comments: commentsWithAuthors };
  },
});

// Writes the facy AI reply as a comment
export const writeFacyComment = internalMutation({
  args: { postId: v.id("posts"), text: v.string() },
  handler: async (ctx, args) => {
    const facyUser = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", "system_facy"))
      .unique();
    if (!facyUser) {
      console.error("System facy user not seeded. Run internal.ai.seedFacyUser.");
      return;
    }
    await ctx.db.insert("comments", {
      postId: args.postId,
      authorId: facyUser._id,
      text: args.text,
    });
  },
});

// The main AI action — runs in Node.js, calls OpenAI
export const generateReply = internalAction({
  args: { postId: v.id("posts") },
  handler: async (ctx, args) => {
    const openaiApiKey = process.env.OPENAI_API_KEY;
    if (!openaiApiKey) {
      console.error("OPENAI_API_KEY not set in Convex environment variables");
      return;
    }

    const post = await ctx.runQuery(internal.aiActions.fetchPostForContext, {
      postId: args.postId,
    });
    if (!post) return;

    const openai = createOpenAI({ apiKey: openaiApiKey });

    const contextLines = post.comments
      .map((c: { authorName: string; text: string }) => `${c.authorName}: ${c.text}`)
      .join("\n");

    const prompt = `You are facy, a helpful and witty AI on a social platform.

Post: "${post.text}"
${contextLines ? `\nThread:\n${contextLines}` : ""}

Reply helpfully and concisely (max 280 chars). Be conversational.`;

    const { text: rawText } = await generateText({
      model: openai("gpt-4o-mini"),
      prompt,
      maxTokens: 150,
    });

    const parsed = replySchema.safeParse({ text: rawText.trim() });
    if (!parsed.success) {
      console.error("AI response validation failed:", parsed.error);
      return;
    }

    await ctx.runMutation(internal.aiActions.writeFacyComment, {
      postId: args.postId,
      text: `✨ ${parsed.data.text}`,
    });
  },
});
```

- [ ] **Step 3: Set OPENAI_API_KEY in Convex environment**

In your terminal (with Convex dev running):

```bash
npx convex env set OPENAI_API_KEY sk-your-key-here
```

- [ ] **Step 4: Seed the system facy user**

Go to Convex dashboard → Functions → run `internal.ai.seedFacyUser` with `{}` args. Alternatively, add a temporary button in the feed page that calls it once, then remove it.

- [ ] **Step 5: Check compilation**

```bash
pnpm dev
```

Expected: no TypeScript errors. Stop server.

- [ ] **Step 6: Commit**

```bash
git add convex/ai.ts convex/aiActions.ts
git commit -m "feat: add facy AI trigger mutation and generateReply action"
```

---

### Task 21: /api/chat route + /chat page

**Files:**
- Create: `app/api/chat/route.ts`
- Create: `app/chat/page.tsx`

- [ ] **Step 1: Create app/api/chat/route.ts**

```typescript
// app/api/chat/route.ts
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

  const plan = (sessionClaims.metadata as Record<string, unknown> | undefined)?.plan;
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
```

- [ ] **Step 2: Create app/chat/page.tsx**

```typescript
// app/chat/page.tsx
"use client";

import { useChat } from "ai/react";
import ProGate from "@/components/ProGate";
import AppShell from "@/components/AppShell";
import { Sparkles, Send } from "lucide-react";
import { useEffect, useRef } from "react";

function ChatUI() {
  const { messages, input, handleInputChange, handleSubmit, isLoading } =
    useChat({ api: "/api/chat" });
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  return (
    <AppShell>
      <div className="border-b border-[var(--border)] px-4 py-3 flex items-center gap-2">
        <Sparkles size={20} className="text-purple-400" />
        <h1 className="font-bold text-xl gradient-text">facy AI</h1>
        <span className="text-xs gradient-bg text-white px-2 py-0.5 rounded-full font-bold">
          PRO
        </span>
      </div>

      <div className="flex flex-col h-[calc(100vh-57px)]">
        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.length === 0 && (
            <div className="text-center text-[var(--text-muted)] mt-16">
              <Sparkles size={48} className="mx-auto mb-4 text-purple-400 opacity-50" />
              <p className="text-lg font-medium">Chat with facy AI</p>
              <p className="text-sm mt-1">Ask me anything about your social feed, ideas, or just chat.</p>
            </div>
          )}
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
            >
              {m.role === "assistant" && (
                <div className="w-8 h-8 rounded-full gradient-bg flex items-center justify-center text-white font-black text-sm mr-2 flex-shrink-0 mt-0.5">
                  f
                </div>
              )}
              <div
                className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                  m.role === "user"
                    ? "gradient-bg text-white rounded-br-sm"
                    : "bg-[var(--bg-card)] text-[var(--text)] rounded-bl-sm"
                }`}
              >
                {m.content}
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex justify-start">
              <div className="w-8 h-8 rounded-full gradient-bg flex items-center justify-center text-white font-black text-sm mr-2 flex-shrink-0">
                f
              </div>
              <div className="bg-[var(--bg-card)] rounded-2xl rounded-bl-sm px-4 py-3">
                <div className="flex gap-1">
                  <span className="w-2 h-2 bg-purple-400 rounded-full animate-bounce [animation-delay:0ms]" />
                  <span className="w-2 h-2 bg-purple-400 rounded-full animate-bounce [animation-delay:150ms]" />
                  <span className="w-2 h-2 bg-purple-400 rounded-full animate-bounce [animation-delay:300ms]" />
                </div>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <form
          onSubmit={handleSubmit}
          className="border-t border-[var(--border)] p-4 flex gap-3"
        >
          <input
            value={input}
            onChange={handleInputChange}
            placeholder="Message facy AI…"
            className="flex-1 bg-[var(--bg-card)] border border-[var(--border)] rounded-full px-4 py-2.5 text-sm outline-none focus:border-purple-500 transition-colors"
          />
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            className="gradient-bg text-white w-10 h-10 rounded-full flex items-center justify-center disabled:opacity-50 hover:opacity-90 transition-opacity flex-shrink-0"
          >
            <Send size={16} />
          </button>
        </form>
      </div>
    </AppShell>
  );
}

export default function ChatPage() {
  return (
    <ProGate>
      <ChatUI />
    </ProGate>
  );
}
```

- [ ] **Step 3: Add OPENAI_API_KEY to .env.local for local Next.js route handler**

Add to `.env.local`:
```
OPENAI_API_KEY=sk-your-key-here
```

(The Convex environment variable set in Task 20 covers the Convex action. This covers the Next.js route handler.)

- [ ] **Step 4: Verify full flow**

```bash
pnpm dev
```

1. Sign in as a Pro user (set `publicMetadata.plan = "pro"` in Clerk Dashboard for your test user)
2. Navigate to `/chat` — should show the facy AI chat interface
3. Send a message — should stream a reply from GPT-4o-mini
4. Sign in as a Free user — `/chat` should redirect to `/upgrade`

- [ ] **Step 5: Commit**

```bash
git add app/api/chat app/chat
git commit -m "feat: add facy AI chat page and streaming API route"
```

---

### Task 22: Final integration check

- [ ] **Step 1: Run dev server and test all features end-to-end**

```bash
pnpm dev
```

Checklist:
- [ ] Landing page shown for unauthenticated users
- [ ] Sign up creates user, webhook fires, user appears in Convex `users` table
- [ ] Feed loads with infinite scroll
- [ ] Post with text creates successfully, appears in feed
- [ ] Post with image uploads, image renders in feed
- [ ] Like toggle updates count immediately (optimistic) + persists
- [ ] Bookmark toggle persists, post appears in /bookmarks
- [ ] Thread page loads, comments can be added
- [ ] Nested replies work
- [ ] Comment like works
- [ ] `/upgrade` page renders Free/Pro comparison
- [ ] Pro user: `/chat` loads, streaming AI response works
- [ ] Free user: `/chat` redirects to `/upgrade`
- [ ] Pro user: posting `@facy` in a thread triggers AI reply within a few seconds

- [ ] **Step 2: Final commit**

```bash
git add -A
git commit -m "feat: complete facy social platform — all 3 layers"
```
