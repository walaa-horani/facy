"use client";

import { usePaginatedQuery, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useEffect, useRef } from "react";
import { Authenticated, Unauthenticated } from "convex/react";
import { SignInButton, SignUpButton } from "@clerk/nextjs";
import AppShell from "@/components/AppShell";
import PostCard from "@/components/PostCard";
import PostComposer from "@/components/PostComposer";

function ForYouFeed() {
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
    <>
      {results.map((post) => (
        <PostCard key={post._id} post={post} />
      ))}
      {status === "LoadingMore" && (
        <div className="p-8 flex justify-center">
          <div className="w-6 h-6 rounded-full border-2 border-purple-400 border-t-transparent animate-spin" />
        </div>
      )}
      <div ref={sentinelRef} className="h-4" />
    </>
  );
}

function FollowingFeed() {
  const posts = useQuery(api.posts.listFollowingFeed);

  if (posts === undefined) {
    return (
      <div className="p-8 flex justify-center">
        <div className="w-6 h-6 rounded-full border-2 border-purple-400 border-t-transparent animate-spin" />
      </div>
    );
  }

  if (posts.length === 0) {
    return (
      <div className="p-8 text-center text-[var(--text-muted)]">
        <p className="font-semibold text-white mb-1">Nothing here yet</p>
        <p className="text-sm">Follow some people to see their posts here.</p>
      </div>
    );
  }

  return (
    <>
      {posts.map((post) => (
        <PostCard key={post._id} post={post} />
      ))}
    </>
  );
}

function Feed() {
  return (
    <AppShell>
      <Authenticated>
        <PostComposer />
      </Authenticated>
      <div>
        <ForYouFeed />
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
