/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as aggregate from "../aggregate.js";
import type * as ai from "../ai.js";
import type * as aiActions from "../aiActions.js";
import type * as aiHelpers from "../aiHelpers.js";
import type * as bookmarks from "../bookmarks.js";
import type * as comments from "../comments.js";
import type * as follows from "../follows.js";
import type * as http from "../http.js";
import type * as lib_auth from "../lib/auth.js";
import type * as likes from "../likes.js";
import type * as notifications from "../notifications.js";
import type * as posts from "../posts.js";
import type * as users from "../users.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  aggregate: typeof aggregate;
  ai: typeof ai;
  aiActions: typeof aiActions;
  aiHelpers: typeof aiHelpers;
  bookmarks: typeof bookmarks;
  comments: typeof comments;
  follows: typeof follows;
  http: typeof http;
  "lib/auth": typeof lib_auth;
  likes: typeof likes;
  notifications: typeof notifications;
  posts: typeof posts;
  users: typeof users;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  postLikes: import("@convex-dev/aggregate/_generated/component.js").ComponentApi<"postLikes">;
  commentLikes: import("@convex-dev/aggregate/_generated/component.js").ComponentApi<"commentLikes">;
  postComments: import("@convex-dev/aggregate/_generated/component.js").ComponentApi<"postComments">;
  followerCount: import("@convex-dev/aggregate/_generated/component.js").ComponentApi<"followerCount">;
  followingCount: import("@convex-dev/aggregate/_generated/component.js").ComponentApi<"followingCount">;
};
