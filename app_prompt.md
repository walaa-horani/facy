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

## 2. Monetization & Subscription Management
* Integrate **Clerk Billing** to introduce a dual-tier business model: **Free Tier** vs. **Pro Tier**.
* The subscription status must be checked securely on the backend layer to guard premium routes and actions.

---

## 3. Premium AI Architecture (facy Agent)
Upgrading to the **Pro Tier** unlocks advanced AI-driven features powered by the **Vercel AI SDK** and **Vercel AI Gateway** (leveraging its high-performance streaming, caching, and fallback management). 

Implement the following two core AI layers:
1. **1-on-1 Direct Chat:** A dedicated interface/screen where Pro members can interact with a streaming `facy` agent in real-time.
2. **Automated Thread Mentions (`@facy`):**
   * Inside any comment thread, any user can type `@facy` to trigger the assistant.
   * Upon detecting the trigger, the system must read the entire context of the post and the surrounding comment thread.
   * **Strict Access Control Rule:** The agent must evaluate the user's tier and stream an intelligent reply **ONLY** if the user who made the mention is a verified **Pro Member**. If a Free Tier user triggers the mention, the agent must gracefully ignore it and exit silently.

---

## 4. Strict Engineering Guidelines & Type Safety

> ### 🚨 CRITICAL RULE: The TypeScript Anti-Pattern Warning
> While implementing the mutations, handling incoming Svix webhooks, or processing Vercel AI streaming responses, you must strictly adhere to enterprise-grade type safety.
> 
> * **NO FORCED CASTING:** Do **NOT** use `as unknown as MyType` or force-cast dynamic objects using `any` just to silence the TypeScript compiler errors.
> * **Why?** Bypassing type checking creates massive runtime vulnerabilities. If an external API response payload or webhook metadata structure changes slightly, the app will crash silently in production.
> * **The Solution:** Always implement proper runtime type validation using tools like **Zod**, or rely explicitly on Convex's native database schema definitions to safely validate all parameters before processing them.