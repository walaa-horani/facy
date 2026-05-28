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
            post ? (
              <PostCard
                key={post._id}
                post={{ ...post, likeCount: 0, commentCount: 0, viewerLiked: false }}
                viewerBookmarked
              />
            ) : null,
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
